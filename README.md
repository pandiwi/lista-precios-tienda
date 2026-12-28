# PrecioTienda — Lista de Precios Offline (PWA)

Aplicación web progresiva (**PWA 100% offline**) diseñada con la misma estética y experiencia móvil que **FinanzasBI** y **PrestaControl** para gestionar los precios de costo, venta al público y ganancias de tu tienda en soles (`S/`).

## Características

- **PWA instalable y 100% offline**: incluye `manifest.json`, `icon.svg` y Service Worker (`sw.js`) para instalarla en el celular y usarla sin internet.
- **Modo noche profundo (Slate Dark)**: alterna entre modo claro y oscuro guardando tu preferencia.
- **Precio de costo, venta al público y ganancia**:
  - Calcula ganancia (`S/` y `%`) automáticamente.
  - Botones rápidos de margen sugerido (`+15%`, `+25%`, `+35%`, `+50%`) al registrar un producto.
- **3 vistas estilo app móvil** (con barra inferior en celular y pestañas en escritorio):
  - **Catálogo**: búsqueda instantánea, chips de categorías, tabla en escritorio, tarjetas en móvil y botón para compartir precios al público por **WhatsApp** (sin mostrar tu costo).
  - **Resumen**: tablero con KPIs, distribución por categorías y alertas de productos con margen bajo (< 15%) o en pérdida.
  - **Importar / Datos**: carga desde **CSV**, **Excel (`.xlsx` / `.xls`)**, **TXT** o pegando desde **notas**, descarga de plantilla CSV, exportación a CSV y **respaldo/restauración JSON**.

## Publicar en GitHub Pages

1. Ve a **Settings → Pages** en tu repositorio de GitHub.
2. En **Source**, selecciona **Deploy from a branch**.
3. Elige la rama `main` y la carpeta `/ (root)`, luego haz clic en **Save**.
