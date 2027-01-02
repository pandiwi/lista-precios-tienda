// Almacenamiento seguro en localStorage con detección de cuota y control de respaldos

export const LAST_BACKUP_KEY = "lista_precios_ultimo_respaldo_v1";
export const BACKUP_DISMISS_KEY = "lista_precios_aviso_respaldo_omitido_v1";

let quotaErrorHandler = null;
let lastQuotaAlertAt = 0;

export function setQuotaErrorHandler(fn) {
  quotaErrorHandler = typeof fn === "function" ? fn : null;
}

export function safeGetJSON(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch (err) {
    return fallback;
  }
}

export function safeSetJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    const isQuota =
      err &&
      (err.name === "QuotaExceededError" ||
        err.code === 22 ||
        err.code === 1014 ||
        String(err.message || "").toLowerCase().includes("quota"));
    const now = Date.now();
    if (quotaErrorHandler && now - lastQuotaAlertAt > 4000) {
      lastQuotaAlertAt = now;
      quotaErrorHandler(
        isQuota
          ? "Almacenamiento lleno: descarga un respaldo JSON y limpia ventas antiguas."
          : "No se pudo guardar en el dispositivo. Descarga un respaldo JSON."
      );
    }
    return false;
  }
}

export function registrarRespaldoAhora() {
  try {
    localStorage.setItem(LAST_BACKUP_KEY, new Date().toISOString());
    localStorage.removeItem(BACKUP_DISMISS_KEY);
  } catch (err) {}
}

export function obtenerInfoRespaldo() {
  try {
    const iso = localStorage.getItem(LAST_BACKUP_KEY);
    if (!iso) return { fechaISO: null, dias: null };
    const ts = Date.parse(iso);
    if (!Number.isFinite(ts)) return { fechaISO: null, dias: null };
    const dias = Math.floor((Date.now() - ts) / (1000 * 60 * 60 * 24));
    return { fechaISO: iso, dias: Math.max(0, dias) };
  } catch (err) {
    return { fechaISO: null, dias: null };
  }
}

export function posponerAvisoRespaldo() {
  try {
    localStorage.setItem(BACKUP_DISMISS_KEY, String(Date.now()));
  } catch (err) {}
}

export function debeMostrarAvisoRespaldo(totalProductos, totalVentas) {
  // No molestar si el usuario recién empezó con el catálogo de ejemplo y sin ventas
  if (totalProductos <= 10 && totalVentas < 3) return false;
  try {
    const dismissedAt = Number(localStorage.getItem(BACKUP_DISMISS_KEY) || 0);
    if (dismissedAt && Date.now() - dismissedAt < 3 * 24 * 60 * 60 * 1000) {
      return false;
    }
  } catch (err) {}
  const { dias } = obtenerInfoRespaldo();
  return dias === null || dias >= 7;
}

export function calcularUsoAlmacenamientoKB() {
  try {
    let bytes = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith("lista_precios_")) continue;
      const v = localStorage.getItem(k) || "";
      bytes += (k.length + v.length) * 2;
    }
    return Math.round((bytes / 1024) * 10) / 10;
  } catch (err) {
    return 0;
  }
}
