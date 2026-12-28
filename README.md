# Lista de Precios - Mi Tienda

Aplicación web estática (HTML, CSS y JavaScript) para consultar, filtrar y gestionar la lista de precios de una tienda en soles (`S/`).

## Características

- **Búsqueda en tiempo real** por nombre, categoría o unidad.
- **Filtro por categoría** y **ordenamiento** por nombre o precio.
- **Gestión completa (CRUD)**: agrega, edita y elimina productos desde un modal sencillo.
- **Persistencia local**: los cambios se guardan automáticamente en `localStorage` del navegador.
- **Lista de ejemplo**: incluye productos precargados y opción para restaurarlos.
- **Diseño responsivo**: se adapta a escritorio y móvil.

## Uso local

Solo abre `index.html` en tu navegador o levanta un servidor estático:

```bash
python3 -m http.server 8000
```

## Publicar en GitHub Pages

1. Ve a **Settings > Pages** en tu repositorio de GitHub.
2. En **Source**, selecciona **Deploy from a branch**.
3. Elige la rama `main` y la carpeta `/ (root)`, luego haz clic en **Save**.
