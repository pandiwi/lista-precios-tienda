# Lista de Precios - Mi Tienda

Aplicación web estática (HTML, CSS y JavaScript) para consultar, filtrar y gestionar la lista de precios de una tienda en soles (`S/`).

## Características

- **Precio de costo y precio de venta al público**: registra ambos valores y calcula automáticamente la **ganancia** (`S/` y `%`).
- **Modo noche (Dark Mode)**: alterna entre tema claro y oscuro, recordando tu preferencia en el navegador.
- **Importación flexible**: agrega o reemplaza productos desde archivos **CSV**, **Excel (`.xlsx` / `.xls`)**, **TXT** o pegando directamente desde tus **notas** (acepta comas, punto y coma, tabulaciones de Excel o barras `|`).
- **Exportación y plantilla CSV**: descarga tu lista actual o una plantilla de ejemplo en CSV.
- **Búsqueda, filtros y ordenamiento**: filtra por texto o categoría y ordena por nombre, precio de venta, precio de costo o ganancia.
- **Persistencia local**: los cambios se guardan automáticamente en `localStorage`.

## Formato para importar (CSV / XLSX / Notas)

Columnas recomendadas:

```csv
Producto,Categoría,Unidad,Precio Costo,Precio Venta
Arroz extra Costeño,Abarrotes,Kg,3.80,4.80
Leche evaporada Gloria 400g,Lácteos,Lata,3.40,4.20
```

Al pegar notas rápidas también puedes usar solo 3 columnas (`Nombre, Costo, Venta`), por ejemplo:

```text
Galleta soda, 0.80, 1.20
Agua mineral 625ml; 1.20; 2.00
```

## Uso local

Abre `index.html` en tu navegador o levanta un servidor estático:

```bash
python3 -m http.server 8000
```

## Publicar en GitHub Pages

1. Ve a **Settings > Pages** en tu repositorio de GitHub.
2. En **Source**, selecciona **Deploy from a branch**.
3. Elige la rama `main` y la carpeta `/ (root)`, luego haz clic en **Save**.
