// Lógica de pagos simples, pagos mixtos (divididos) y fiados con abonos
import { redondearMoneda } from "./utils.js";

export const METODOS_BASE = ["Efectivo", "Yape", "Plin"];
export const METODOS_TODOS = ["Efectivo", "Yape", "Plin", "Mixto", "Fiado"];

export function normalizarPagosMixtos(pagosRaw) {
  if (!Array.isArray(pagosRaw)) return [];
  const mapa = new Map();
  pagosRaw.forEach((p) => {
    if (!p || typeof p !== "object") return;
    const metodo = METODOS_BASE.includes(p.metodo) ? p.metodo : "Efectivo";
    const monto = redondearMoneda(Math.max(0, Number(p.monto) || 0));
    if (monto <= 0) return;
    mapa.set(metodo, redondearMoneda((mapa.get(metodo) || 0) + monto));
  });
  return Array.from(mapa.entries()).map(([metodo, monto]) => ({ metodo, monto }));
}

export function esVentaFiadoPendienteBase(v) {
  return Boolean(v && (v.pagado === false || (v.metodoPago === "Fiado" && v.pagado !== true)));
}

export function totalAbonadoVenta(v) {
  if (!v) return 0;
  if (Array.isArray(v.abonos) && v.abonos.length > 0) {
    const suma = v.abonos.reduce((acc, a) => acc + Math.max(0, Number(a && a.monto) || 0), 0);
    return redondearMoneda(Math.min(Number(v.total || 0), suma));
  }
  return v.pagado === true ? redondearMoneda(v.total || 0) : 0;
}

export function saldoPendienteVenta(v) {
  if (!v || !esVentaFiadoPendienteBase(v)) return 0;
  return Math.max(0, redondearMoneda(Number(v.total || 0) - totalAbonadoVenta(v)));
}

/**
 * Devuelve un mapa { Efectivo, Yape, Plin, Fiado } con los montos efectivos de una venta.
 */
export function calcularDistribucionMetodosVenta(v) {
  const res = { Efectivo: 0, Yape: 0, Plin: 0, Fiado: 0 };
  if (!v) return res;

  const pagosMixtos = normalizarPagosMixtos(v.pagos);
  if (v.metodoPago === "Mixto" && pagosMixtos.length > 0) {
    pagosMixtos.forEach((p) => {
      res[p.metodo] = redondearMoneda((res[p.metodo] || 0) + p.monto);
    });
    return res;
  }

  const abonos = Array.isArray(v.abonos) ? v.abonos : [];
  if (abonos.length > 0) {
    abonos.forEach((a) => {
      const met = METODOS_BASE.includes(a.metodo) ? a.metodo : "Efectivo";
      res[met] = redondearMoneda(res[met] + Math.max(0, Number(a.monto || 0)));
    });
    const saldo = saldoPendienteVenta(v);
    if (saldo > 0) {
      res.Fiado = redondearMoneda(res.Fiado + saldo);
    }
    return res;
  }

  if (res[v.metodoPago] !== undefined) {
    res[v.metodoPago] = redondearMoneda(Number(v.total || 0));
  }
  return res;
}

/**
 * Calcula cuánto ingresó por cada método (Efectivo, Yape, Plin) en una fecha específica.
 * Considera ventas al contado/mixto de esa fecha y abonos de fiados cobrados en esa fecha.
 */
export function calcularIngresosPorFecha(ventas, fechaISO) {
  const res = { Efectivo: 0, Yape: 0, Plin: 0, totalCobrado: 0 };
  if (!Array.isArray(ventas) || !fechaISO) return res;

  ventas.forEach((v) => {
    if (!v) return;
    const abonos = Array.isArray(v.abonos) ? v.abonos : [];

    // 1) Abonos registrados específicamente en esta fecha
    if (abonos.length > 0) {
      abonos.forEach((a) => {
        if (a && a.fecha === fechaISO) {
          const met = METODOS_BASE.includes(a.metodo) ? a.metodo : "Efectivo";
          res[met] = redondearMoneda(res[met] + Math.max(0, Number(a.monto || 0)));
        }
      });
      return;
    }

    // 2) Ventas pagadas sin array de abonos: cuentan en fechaPago (si fue fiado pagado) o fecha de venta
    const fechaEfectiva = v.fueFiado ? v.fechaPago || v.fecha : v.fecha;
    if (fechaEfectiva !== fechaISO) return;
    if (v.pagado === false || v.metodoPago === "Fiado") return;

    const pagosMixtos = normalizarPagosMixtos(v.pagos);
    if (v.metodoPago === "Mixto" && pagosMixtos.length > 0) {
      pagosMixtos.forEach((p) => {
        res[p.metodo] = redondearMoneda(res[p.metodo] + p.monto);
      });
    } else if (METODOS_BASE.includes(v.metodoPago)) {
      res[v.metodoPago] = redondearMoneda(res[v.metodoPago] + Number(v.total || 0));
    }
  });

  res.totalCobrado = redondearMoneda(res.Efectivo + res.Yape + res.Plin);
  return res;
}

export function formatearResumenPagosVenta(v, formatearPrecio) {
  if (!v) return "";
  const pagosMixtos = normalizarPagosMixtos(v.pagos);
  if (v.metodoPago === "Mixto" && pagosMixtos.length > 0) {
    const partes = pagosMixtos.map((p) => `${p.metodo} ${formatearPrecio(p.monto)}`);
    return `Mixto (${partes.join(" + ")})`;
  }
  return v.metodoPago || "Efectivo";
}
