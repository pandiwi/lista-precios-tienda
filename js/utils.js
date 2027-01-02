// Utilidades puras compartidas en PrecioTienda

export function generarId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function fechaHoyISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function fechaHaceDiasISO(dias) {
  const d = new Date();
  d.setDate(d.getDate() - dias);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function formatearFechaCorta(isoStr) {
  const m = String(isoStr || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return String(isoStr || "");
  return `${m[3]}/${m[2]}`;
}

export function normalizarFechaISO(valor) {
  const txt = String(valor || "").trim();
  if (!txt) return "";
  const iso = txt.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (iso) {
    return `${iso[1]}-${iso[2].padStart(2, "0")}-${iso[3].padStart(2, "0")}`;
  }
  const latam = txt.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
  if (latam) {
    let [, d, m, y] = latam;
    if (y.length === 2) y = `20${y}`;
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }
  return "";
}

export function formatearHora12h(horaStr) {
  const s = String(horaStr || "").trim();
  if (!s) return "";
  if (/[ap]\.?\s*m\.?/i.test(s)) return s;
  const m = s.match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return s;
  let hh = parseInt(m[1], 10);
  const mm = m[2];
  const sufijo = hh >= 12 ? "p.\u00A0m." : "a.\u00A0m.";
  hh = hh % 12 || 12;
  return `${String(hh).padStart(2, "0")}:${mm} ${sufijo}`;
}

export function redondearMoneda(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

export function redondearA(valor, paso) {
  if (valor <= 0) return 0;
  if (!paso || paso <= 0) return Number(valor.toFixed(2));
  return Number((Math.round(valor / paso) * paso).toFixed(2));
}

export function formatearCantidad(valor) {
  const num = Number(valor || 0);
  if (Number.isInteger(num)) return String(num);
  return num.toFixed(3).replace(/\.?0+$/, "");
}

export function normalizarBusqueda(texto) {
  return String(texto || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/(\d),(\d)/g, "$1.$2")
    .replace(/(\d+(?:\.\d+)?)\s*(litros?|lts?)\b/g, "$1l")
    .replace(/(\d+(?:\.\d+)?)\s*(ml|g|gr|kg|l)\b/g, (_, num, u) => `${num}${u === "gr" ? "g" : u}`)
    .replace(/[^a-z0-9.\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function escaparCSV(valor) {
  const texto = String(valor ?? "");
  if (texto.includes(",") || texto.includes('"') || texto.includes("\n")) {
    return `"${texto.replace(/"/g, '""')}"`;
  }
  return texto;
}

export function descargarArchivo(contenido, nombreArchivo, tipoMime, conBOM = false) {
  const payload = conBOM ? ["\uFEFF" + contenido] : [contenido];
  const blob = new Blob(payload, { type: tipoMime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nombreArchivo;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
