# PrecioTienda — Lista de Precios y Punto de Venta Offline (PWA)

Aplicación web progresiva (**PWA 100% offline**) pensada para bodegas y tiendas de barrio: gestiona precios de costo, venta al público, bebidas heladas, granel, multi-cuentas, pagos mixtos, fiados con abonos, caja diaria, clientes y stock sin depender de internet.

## Características principales (v3.0.0)

- **Catálogo inteligente**:
  - Precio de costo, venta al público, ganancia (`S/` y `%`), **precio por mayor automático**, **versión helada** para bebidas y **edición rápida** al tocar el precio o stock.
  - **Búsqueda tolerante a tipeo** (sin tildes, palabras separadas y medidas flexibles como `1.5l` / `500g`).
  - **Categorías de bodega** editables y fusionables en lote, **Favoritos (`★`)**, **control de vencimientos** (aviso 15 días antes) y **autocompletado de proveedores**.
  - **Escáner de código de barras** con la cámara del celular (y entrada manual).
  - **Actualización de precios en lote** por categoría (`%` o monto fijo, con redondeo a `0.10` / `0.50`) y selección múltiple por pulsación larga.
- **Lista / Cuentita (punto de venta rápido)**:
  - **Multi-cuentas en espera**: atiende varios clientes en paralelo con pestañas independientes.
  - **Productos a granel (`Kg` / `g`)** y **precio por monto** (ingresa cuánto lleva el cliente en soles y calcula la cantidad exacta).
  - **Pegar cuentita desde WhatsApp o notas** con reconocimiento inteligente de productos y precios.
  - **Descuentos rápidos** (`S/` o `%`), **métodos de pago** (`Efectivo`, `Yape`, `Plin`, **Pago mixto/dividido**, `Fiado` con abono inicial), **calculadora de vuelto** y **fecha/hora pasada opcional**.
  - **Ticket visual (PNG)** listo para compartir por WhatsApp o descargar, **impresión de comprobante**, envío de texto por WhatsApp y copiado rápido.
- **Clientes y fiados**:
  - Sección dedicada de **Clientes** con teléfono (WhatsApp directo), etiquetas, tope de fiado, filtros y cobro agrupado.
  - **Fiados con abonos parciales**, registro de fiados pasados, edición de cuentas pasadas y anulación con devolución automática de stock.
- **Resumen del negocio y Caja diaria**:
  - Ventas y ganancia por período (`Hoy`, `Ayer`, `7 días`, `Este mes`, `Todo`), desglose exacto por método de pago (incluyendo pagos mixtos y abonos) y ranking de **Más vendidos**.
  - **Caja diaria, gastos y cierre (arqueo)**: sencillo inicial, registro de gastos/salidas por categoría y método, cálculo de efectivo esperado, ganancia neta aproximada, cuadre de caja y cierre compartible por WhatsApp.
  - **Valor del inventario**, **control de vencimientos**, alertas de margen y **lista de reposición agrupada por proveedor** con pedido directo por WhatsApp para cada proveedor.
- **Importar, Seguridad de datos y Ajustes**:
  - Importa productos desde **CSV**, **Excel (`.xlsx` / `.xls`)**, **TXT** o **notas libres**, y ajusta stock con notas rápidas (`+`, `-`, `=`).
  - **Respaldo JSON completo (v5)**: incluye productos, ajustes, cuentas en espera, ventas, clientes y caja diaria, con indicador de último respaldo, uso de almacenamiento, alerta si el almacenamiento se llena y recordatorio suave periódico.
  - **Botón "Deshacer"** en notificaciones al quitar ítems de una cuenta, limpiar una cuenta, eliminar productos, borrar abonos o eliminar gastos.
  - Tema **Claro / Oscuro / Automático** y actualización PWA en un toque.

## Estructura del proyecto

- [`index.html`](index.html) — Interfaz principal y modales.
- [`styles.css`](styles.css) — Estilos responsivos (móvil + escritorio, tema claro/oscuro).
- [`app.js`](app.js) — Orquestación principal de vistas y eventos (ES module).
- `js/` — Módulos enfocados:
  - [`js/utils.js`](js/utils.js) — Utilidades de fechas, formato, búsqueda y exportación.
  - [`js/storage.js`](js/storage.js) — Persistencia segura en `localStorage`, control de cuota y estado de respaldos.
  - [`js/undo.js`](js/undo.js) — Controlador de toasts con acción rápida *Deshacer*.
  - [`js/pagos.js`](js/pagos.js) — Pagos mixtos, abonos de fiados y distribución de ingresos.
  - [`js/caja.js`](js/caja.js) — Caja diaria, gastos/egresos y arqueo de efectivo.
  - [`js/proveedores.js`](js/proveedores.js) — Autocompletado de proveedores y pedidos agrupados.
  - [`js/ticket.js`](js/ticket.js) — Generador de ticket visual PNG (Canvas 100% offline) e impresión.
- [`sw.js`](sw.js) y [`manifest.json`](manifest.json) — Soporte PWA offline.
