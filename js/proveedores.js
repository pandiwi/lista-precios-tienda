// Proveedores y lista de reposición agrupada por proveedor

export const SIN_PROVEEDOR = "Sin proveedor asignado";

export function obtenerProveedoresUnicos(productos) {
  const mapa = new Map();
  (Array.isArray(productos) ? productos : []).forEach((p) => {
    const raw = String((p && p.proveedor) || "").trim();
    if (!raw) return;
    const key = raw.toLowerCase();
    if (!mapa.has(key)) {
      mapa.set(key, raw);
    }
  });
  return Array.from(mapa.values()).sort((a, b) => a.localeCompare(b, "es"));
}

export function agruparReposicionPorProveedor(paraReponer) {
  const gruposMap = new Map();

  (Array.isArray(paraReponer) ? paraReponer : []).forEach((p) => {
    const raw = String((p && p.proveedor) || "").trim();
    const key = raw ? raw.toLowerCase() : "__sin_proveedor__";
    const nombre = raw || SIN_PROVEEDOR;
    if (!gruposMap.has(key)) {
      gruposMap.set(key, {
        key,
        proveedor: nombre,
        sinProveedor: !raw,
        items: []
      });
    }
    gruposMap.get(key).items.push(p);
  });

  return Array.from(gruposMap.values()).sort((a, b) => {
    if (a.sinProveedor !== b.sinProveedor) return a.sinProveedor ? 1 : -1;
    return a.proveedor.localeCompare(b.proveedor, "es");
  });
}

export function construirTextoPedidoProveedor(
  nombreTienda,
  proveedor,
  items,
  formatearCantidad
) {
  const titulo =
    proveedor && proveedor !== SIN_PROVEEDOR
      ? `*${nombreTienda} — Pedido para ${proveedor}*`
      : `*${nombreTienda} — Lista de reposición*`;

  const lineas = items.map((p) => {
    const sugerido = Math.max(1, Math.ceil((Number(p.stockMinimo) || 5) - (Number(p.stock) || 0)));
    return `• ${p.nombre} (${p.unidad}) — Stock: ${formatearCantidad(p.stock)} · Pedir aprox.: ${sugerido}`;
  });

  return `${titulo}\n\n${lineas.join("\n")}`;
}

export function construirTextoPedidoAgrupado(nombreTienda, grupos, formatearCantidad) {
  const bloques = grupos.map((g) => {
    const encabezado = `*${g.proveedor}*`;
    const lineas = g.items.map(
      (p) => `• ${p.nombre} (${p.unidad}) — Stock: ${formatearCantidad(p.stock)}`
    );
    return `${encabezado}\n${lineas.join("\n")}`;
  });
  return `*${nombreTienda} — Lista de reposición*\n\n${bloques.join("\n\n")}`;
}
