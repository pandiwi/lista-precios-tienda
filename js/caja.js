// Caja diaria, gastos/egresos y cierre de caja (arqueo de efectivo)
import { generarId, fechaHoyISO, formatearFechaCorta, redondearMoneda } from "./utils.js";
import { safeGetJSON, safeSetJSON } from "./storage.js";
import { calcularIngresosPorFecha, METODOS_BASE } from "./pagos.js";

export const CAJA_KEY = "lista_precios_caja_v1";

export const CATEGORIAS_GASTO = [
  "Mercadería",
  "Servicios",
  "Pasajes / Delivery",
  "Retiro de caja",
  "Otros"
];

export function crearEstadoCajaVacio() {
  return {
    aperturas: {},
    gastos: []
  };
}

export function normalizarGasto(g) {
  if (!g || typeof g !== "object") return null;
  const concepto = String(g.concepto || "").trim();
  const monto = redondearMoneda(Math.max(0, Number(g.monto) || 0));
  if (!concepto || monto <= 0) return null;
  return {
    id: String(g.id || generarId()),
    fecha: /^\d{4}-\d{2}-\d{2}$/.test(String(g.fecha || "")) ? String(g.fecha) : fechaHoyISO(),
    hora: String(g.hora || ""),
    concepto,
    categoria: CATEGORIAS_GASTO.includes(g.categoria) ? g.categoria : "Otros",
    monto,
    metodo: METODOS_BASE.includes(g.metodo) ? g.metodo : "Efectivo"
  };
}

export function normalizarEstadoCaja(raw) {
  const base = crearEstadoCajaVacio();
  if (!raw || typeof raw !== "object") return base;

  if (raw.aperturas && typeof raw.aperturas === "object") {
    Object.entries(raw.aperturas).forEach(([fecha, ap]) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || !ap || typeof ap !== "object") return;
      base.aperturas[fecha] = {
        montoInicial: redondearMoneda(Math.max(0, Number(ap.montoInicial) || 0)),
        montoContado:
          ap.montoContado !== null && ap.montoContado !== undefined && ap.montoContado !== ""
            ? redondearMoneda(Math.max(0, Number(ap.montoContado) || 0))
            : null,
        nota: String(ap.nota || "").trim(),
        hora: String(ap.hora || ""),
        cerrado: Boolean(ap.cerrado)
      };
    });
  }

  if (Array.isArray(raw.gastos)) {
    base.gastos = raw.gastos.map(normalizarGasto).filter(Boolean);
  }

  return base;
}

export function cargarEstadoCaja() {
  return normalizarEstadoCaja(safeGetJSON(CAJA_KEY, null));
}

export function guardarEstadoCaja(estadoCaja) {
  return safeSetJSON(CAJA_KEY, estadoCaja);
}

export function obtenerAperturaFecha(estadoCaja, fechaISO = fechaHoyISO()) {
  const ap = estadoCaja && estadoCaja.aperturas && estadoCaja.aperturas[fechaISO];
  if (ap) return ap;
  return {
    montoInicial: 0,
    montoContado: null,
    nota: "",
    hora: "",
    cerrado: false
  };
}

export function obtenerGastosPorFecha(estadoCaja, fechaISO = fechaHoyISO()) {
  const lista = estadoCaja && Array.isArray(estadoCaja.gastos) ? estadoCaja.gastos : [];
  return lista.filter((g) => g.fecha === fechaISO);
}

export function calcularArqueoDia(fechaISO, ventas, estadoCaja) {
  const apertura = obtenerAperturaFecha(estadoCaja, fechaISO);
  const ingresos = calcularIngresosPorFecha(ventas, fechaISO);
  const gastosDia = obtenerGastosPorFecha(estadoCaja, fechaISO);

  const gastosEfectivo = redondearMoneda(
    gastosDia.filter((g) => g.metodo === "Efectivo").reduce((acc, g) => acc + g.monto, 0)
  );
  const gastosDigitales = redondearMoneda(
    gastosDia.filter((g) => g.metodo !== "Efectivo").reduce((acc, g) => acc + g.monto, 0)
  );
  const totalGastos = redondearMoneda(gastosEfectivo + gastosDigitales);

  const efectivoInicial = redondearMoneda(apertura.montoInicial || 0);
  const efectivoEsperado = redondearMoneda(efectivoInicial + ingresos.Efectivo - gastosEfectivo);
  const montoContado = apertura.montoContado;
  const diferencia =
    montoContado !== null && montoContado !== undefined
      ? redondearMoneda(montoContado - efectivoEsperado)
      : null;

  const ventasDia = (Array.isArray(ventas) ? ventas : []).filter((v) => v && v.fecha === fechaISO);
  const gananciaVentas = redondearMoneda(
    ventasDia.reduce((acc, v) => acc + Number(v.ganancia || 0), 0)
  );
  const gananciaNeta = redondearMoneda(gananciaVentas - totalGastos);

  return {
    fecha: fechaISO,
    apertura,
    efectivoInicial,
    ingresos,
    gastosDia,
    gastosEfectivo,
    gastosDigitales,
    totalGastos,
    efectivoEsperado,
    montoContado,
    diferencia,
    gananciaVentas,
    gananciaNeta
  };
}

export function construirTextoCierreCaja(nombreTienda, arqueo, formatearPrecio) {
  const lineas = [
    `*${nombreTienda} — Cierre de caja (${formatearFechaCorta(arqueo.fecha)})*`,
    "",
    `Apertura (sencillo): ${formatearPrecio(arqueo.efectivoInicial)}`,
    `Ingresos Efectivo: ${formatearPrecio(arqueo.ingresos.Efectivo)}`,
    `Ingresos Yape: ${formatearPrecio(arqueo.ingresos.Yape)}`,
    `Ingresos Plin: ${formatearPrecio(arqueo.ingresos.Plin)}`,
    `Total cobrado: ${formatearPrecio(arqueo.ingresos.totalCobrado)}`,
    "",
    `Gastos en efectivo: -${formatearPrecio(arqueo.gastosEfectivo)}`,
    ...(arqueo.gastosDigitales > 0
      ? [`Gastos Yape/Plin: -${formatearPrecio(arqueo.gastosDigitales)}`]
      : []),
    `*Efectivo esperado en caja: ${formatearPrecio(arqueo.efectivoEsperado)}*`
  ];

  if (arqueo.montoContado !== null) {
    lineas.push(`Efectivo contado: ${formatearPrecio(arqueo.montoContado)}`);
    const diff = arqueo.diferencia;
    const estado =
      Math.abs(diff) < 0.005
        ? "Cuadra exacto ✅"
        : diff > 0
        ? `Sobrante +${formatearPrecio(diff)}`
        : `Faltante -${formatearPrecio(Math.abs(diff))}`;
    lineas.push(`Diferencia: ${estado}`);
  }

  lineas.push(`Ganancia neta aprox.: ${formatearPrecio(arqueo.gananciaNeta)}`);
  return lineas.join("\n");
}
