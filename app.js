const STORAGE_KEY = "lista_precios_tienda_v1";

const PRODUCTOS_EJEMPLO = [
  { id: "1", nombre: "Arroz extra Costeño", categoria: "Abarrotes", unidad: "Kg", precio: 4.80 },
  { id: "2", nombre: "Azúcar rubia Cartavio", categoria: "Abarrotes", unidad: "Kg", precio: 3.90 },
  { id: "3", nombre: "Aceite vegetal Primor 1L", categoria: "Abarrotes", unidad: "Botella", precio: 9.50 },
  { id: "4", nombre: "Leche evaporada Gloria 400g", categoria: "Lácteos", unidad: "Lata", precio: 4.20 },
  { id: "5", nombre: "Yogurt natural Laive 1L", categoria: "Lácteos", unidad: "Botella", precio: 7.50 },
  { id: "6", nombre: "Pan de molde blanco", categoria: "Panadería", unidad: "Bolsa", precio: 6.20 },
  { id: "7", nombre: "Gaseosa Inca Kola 1.5L", categoria: "Bebidas", unidad: "Botella", precio: 7.00 },
  { id: "8", nombre: "Agua sin gas San Luis 625ml", categoria: "Bebidas", unidad: "Botella", precio: 2.00 },
  { id: "9", nombre: "Detergente Ariel 800g", categoria: "Limpieza", unidad: "Bolsa", precio: 11.90 },
  { id: "10", nombre: "Jabón líquido para platos 500ml", categoria: "Limpieza", unidad: "Botella", precio: 5.50 }
];

let productos = cargarProductos();

const elBusqueda = document.getElementById("busqueda");
const elFiltroCategoria = document.getElementById("filtro-categoria");
const elOrdenar = document.getElementById("ordenar");
const elLista = document.getElementById("lista-productos");
const elSinResultados = document.getElementById("sin-resultados");
const elStatTotal = document.getElementById("stat-total");
const elStatCategorias = document.getElementById("stat-categorias");
const elStatPromedio = document.getElementById("stat-promedio");

const elModal = document.getElementById("modal-producto");
const elModalTitulo = document.getElementById("modal-titulo");
const elForm = document.getElementById("form-producto");
const elInputId = document.getElementById("producto-id");
const elInputNombre = document.getElementById("producto-nombre");
const elInputCategoria = document.getElementById("producto-categoria");
const elInputUnidad = document.getElementById("producto-unidad");
const elInputPrecio = document.getElementById("producto-precio");
const elDatalistCategorias = document.getElementById("categorias-sugeridas");

function cargarProductos() {
  try {
    const guardado = localStorage.getItem(STORAGE_KEY);
    if (guardado) {
      const parsed = JSON.parse(guardado);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (err) {
    console.error("Error al leer localStorage:", err);
  }
  return structuredClone(PRODUCTOS_EJEMPLO);
}

function guardarProductos() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(productos));
  } catch (err) {
    console.error("Error al guardar en localStorage:", err);
  }
}

function formatearPrecio(valor) {
  return `S/ ${Number(valor).toFixed(2)}`;
}

function obtenerCategoriasUnicas() {
  return [...new Set(productos.map((p) => p.categoria.trim()).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, "es")
  );
}

function actualizarSelectCategorias() {
  const seleccionActual = elFiltroCategoria.value;
  const categorias = obtenerCategoriasUnicas();

  elFiltroCategoria.innerHTML = '<option value="todas">Todas las categorías</option>';
  categorias.forEach((cat) => {
    const option = document.createElement("option");
    option.value = cat;
    option.textContent = cat;
    elFiltroCategoria.appendChild(option);
  });

  if (categorias.includes(seleccionActual)) {
    elFiltroCategoria.value = seleccionActual;
  }

  elDatalistCategorias.innerHTML = "";
  categorias.forEach((cat) => {
    const option = document.createElement("option");
    option.value = cat;
    elDatalistCategorias.appendChild(option);
  });
}

function obtenerProductosFiltrados() {
  const texto = elBusqueda.value.trim().toLowerCase();
  const categoria = elFiltroCategoria.value;
  const orden = elOrdenar.value;

  const filtrados = productos.filter((p) => {
    const coincideTexto =
      !texto ||
      p.nombre.toLowerCase().includes(texto) ||
      p.categoria.toLowerCase().includes(texto) ||
      p.unidad.toLowerCase().includes(texto);
    const coincideCategoria = categoria === "todas" || p.categoria === categoria;
    return coincideTexto && coincideCategoria;
  });

  filtrados.sort((a, b) => {
    switch (orden) {
      case "nombre-desc":
        return b.nombre.localeCompare(a.nombre, "es");
      case "precio-asc":
        return a.precio - b.precio;
      case "precio-desc":
        return b.precio - a.precio;
      case "nombre-asc":
      default:
        return a.nombre.localeCompare(b.nombre, "es");
    }
  });

  return filtrados;
}

function renderizar() {
  actualizarSelectCategorias();
  const filtrados = obtenerProductosFiltrados();

  elLista.innerHTML = "";

  if (filtrados.length === 0) {
    elSinResultados.classList.remove("hidden");
  } else {
    elSinResultados.classList.add("hidden");
    filtrados.forEach((producto) => {
      const tr = document.createElement("tr");

      const tdNombre = document.createElement("td");
      tdNombre.textContent = producto.nombre;

      const tdCategoria = document.createElement("td");
      const badge = document.createElement("span");
      badge.className = "badge";
      badge.textContent = producto.categoria;
      tdCategoria.appendChild(badge);

      const tdUnidad = document.createElement("td");
      tdUnidad.textContent = producto.unidad;

      const tdPrecio = document.createElement("td");
      tdPrecio.className = "text-right price-cell";
      tdPrecio.textContent = formatearPrecio(producto.precio);

      const tdAcciones = document.createElement("td");
      tdAcciones.className = "text-center";

      const btnEditar = document.createElement("button");
      btnEditar.type = "button";
      btnEditar.className = "btn-icon";
      btnEditar.textContent = "Editar";
      btnEditar.addEventListener("click", () => abrirModalEditar(producto));

      const btnEliminar = document.createElement("button");
      btnEliminar.type = "button";
      btnEliminar.className = "btn-icon delete";
      btnEliminar.textContent = "Eliminar";
      btnEliminar.addEventListener("click", () => eliminarProducto(producto.id, producto.nombre));

      tdAcciones.appendChild(btnEditar);
      tdAcciones.appendChild(btnEliminar);

      tr.appendChild(tdNombre);
      tr.appendChild(tdCategoria);
      tr.appendChild(tdUnidad);
      tr.appendChild(tdPrecio);
      tr.appendChild(tdAcciones);
      elLista.appendChild(tr);
    });
  }

  const totalCategorias = obtenerCategoriasUnicas().length;
  const promedio =
    filtrados.length > 0
      ? filtrados.reduce((acc, item) => acc + Number(item.precio), 0) / filtrados.length
      : 0;

  elStatTotal.textContent = String(filtrados.length);
  elStatCategorias.textContent = String(totalCategorias);
  elStatPromedio.textContent = formatearPrecio(promedio);
}

function abrirModalNuevo() {
  elModalTitulo.textContent = "Nuevo producto";
  elForm.reset();
  elInputId.value = "";
  elModal.showModal();
  elInputNombre.focus();
}

function abrirModalEditar(producto) {
  elModalTitulo.textContent = "Editar producto";
  elInputId.value = producto.id;
  elInputNombre.value = producto.nombre;
  elInputCategoria.value = producto.categoria;
  elInputUnidad.value = producto.unidad;
  elInputPrecio.value = Number(producto.precio).toFixed(2);
  elModal.showModal();
  elInputNombre.focus();
}

function eliminarProducto(id, nombre) {
  if (!confirm(`¿Seguro que deseas eliminar "${nombre}"?`)) return;
  productos = productos.filter((p) => p.id !== id);
  guardarProductos();
  renderizar();
}

function guardarDesdeFormulario(event) {
  event.preventDefault();

  const id = elInputId.value.trim();
  const nombre = elInputNombre.value.trim();
  const categoria = elInputCategoria.value.trim();
  const unidad = elInputUnidad.value.trim();
  const precio = parseFloat(elInputPrecio.value);

  if (!nombre || !categoria || !unidad || Number.isNaN(precio) || precio < 0) {
    return;
  }

  if (id) {
    productos = productos.map((p) =>
      p.id === id ? { ...p, nombre, categoria, unidad, precio } : p
    );
  } else {
    const nuevoId =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : String(Date.now());
    productos.push({ id: nuevoId, nombre, categoria, unidad, precio });
  }

  guardarProductos();
  elModal.close();
  renderizar();
}

function restaurarEjemplos() {
  if (!confirm("¿Restaurar la lista original de productos de ejemplo?")) return;
  productos = structuredClone(PRODUCTOS_EJEMPLO);
  guardarProductos();
  renderizar();
}

document.getElementById("btn-nuevo").addEventListener("click", abrirModalNuevo);
document.getElementById("btn-cerrar-modal").addEventListener("click", () => elModal.close());
document.getElementById("btn-cancelar").addEventListener("click", () => elModal.close());
document.getElementById("btn-restaurar").addEventListener("click", restaurarEjemplos);
elForm.addEventListener("submit", guardarDesdeFormulario);
elBusqueda.addEventListener("input", renderizar);
elFiltroCategoria.addEventListener("change", renderizar);
elOrdenar.addEventListener("change", renderizar);

renderizar();
