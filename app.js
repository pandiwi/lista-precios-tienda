const STORAGE_KEY = "lista_precios_tienda_v1";
const THEME_KEY = "lista_precios_tema";

const PRODUCTOS_EJEMPLO = [
  { id: "1", nombre: "Arroz extra Costeño", categoria: "Abarrotes", unidad: "Kg", precioCosto: 3.80, precioVenta: 4.80 },
  { id: "2", nombre: "Azúcar rubia Cartavio", categoria: "Abarrotes", unidad: "Kg", precioCosto: 3.10, precioVenta: 3.90 },
  { id: "3", nombre: "Aceite vegetal Primor 1L", categoria: "Abarrotes", unidad: "Botella", precioCosto: 7.90, precioVenta: 9.50 },
  { id: "4", nombre: "Leche evaporada Gloria 400g", categoria: "Lácteos", unidad: "Lata", precioCosto: 3.40, precioVenta: 4.20 },
  { id: "5", nombre: "Yogurt natural Laive 1L", categoria: "Lácteos", unidad: "Botella", precioCosto: 5.80, precioVenta: 7.50 },
  { id: "6", nombre: "Pan de molde blanco", categoria: "Panadería", unidad: "Bolsa", precioCosto: 4.90, precioVenta: 6.20 },
  { id: "7", nombre: "Gaseosa Inca Kola 1.5L", categoria: "Bebidas", unidad: "Botella", precioCosto: 5.50, precioVenta: 7.00 },
  { id: "8", nombre: "Agua sin gas San Luis 625ml", categoria: "Bebidas", unidad: "Botella", precioCosto: 1.20, precioVenta: 2.00 },
  { id: "9", nombre: "Detergente Ariel 800g", categoria: "Limpieza", unidad: "Bolsa", precioCosto: 9.60, precioVenta: 11.90 },
  { id: "10", nombre: "Jabón líquido para platos 500ml", categoria: "Limpieza", unidad: "Botella", precioCosto: 4.10, precioVenta: 5.50 }
];

let productos = cargarProductos();
let productosPendientesImportar = [];

// Elementos principales
const elBtnTema = document.getElementById("btn-tema");
const elBusqueda = document.getElementById("busqueda");
const elFiltroCategoria = document.getElementById("filtro-categoria");
const elOrdenar = document.getElementById("ordenar");
const elLista = document.getElementById("lista-productos");
const elSinResultados = document.getElementById("sin-resultados");
const elStatTotal = document.getElementById("stat-total");
const elStatCategorias = document.getElementById("stat-categorias");
const elStatPromedioVenta = document.getElementById("stat-promedio-venta");
const elStatPromedioGanancia = document.getElementById("stat-promedio-ganancia");

// Modal producto
const elModal = document.getElementById("modal-producto");
const elModalTitulo = document.getElementById("modal-titulo");
const elForm = document.getElementById("form-producto");
const elInputId = document.getElementById("producto-id");
const elInputNombre = document.getElementById("producto-nombre");
const elInputCategoria = document.getElementById("producto-categoria");
const elInputUnidad = document.getElementById("producto-unidad");
const elInputCosto = document.getElementById("producto-costo");
const elInputVenta = document.getElementById("producto-venta");
const elPreviewGanancia = document.getElementById("preview-ganancia");
const elDatalistCategorias = document.getElementById("categorias-sugeridas");

// Modal importar
const elModalImportar = document.getElementById("modal-importar");
const elFormImportar = document.getElementById("form-importar");
const elInputArchivo = document.getElementById("input-archivo");
const elInputNotas = document.getElementById("input-notas");
const elModoImportar = document.getElementById("modo-importar");
const elImportPreview = document.getElementById("import-preview");
const elImportError = document.getElementById("import-error");
const elBtnConfirmarImportar = document.getElementById("btn-confirmar-importar");
const elTabBtns = document.querySelectorAll(".tab-btn");
const elTabArchivo = document.getElementById("tab-archivo");
const elTabNotas = document.getElementById("tab-notas");

function generarId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function normalizarProducto(item) {
  const precioVenta = Number(
    item.precioVenta !== undefined ? item.precioVenta : item.precio ?? 0
  );
  const precioCosto = Number(item.precioCosto !== undefined ? item.precioCosto : 0);

  return {
    id: item.id ? String(item.id) : generarId(),
    nombre: String(item.nombre || "").trim(),
    categoria: String(item.categoria || "General").trim() || "General",
    unidad: String(item.unidad || "Unidad").trim() || "Unidad",
    precioCosto: Number.isFinite(precioCosto) && precioCosto >= 0 ? precioCosto : 0,
    precioVenta: Number.isFinite(precioVenta) && precioVenta >= 0 ? precioVenta : 0
  };
}

function cargarProductos() {
  try {
    const guardado = localStorage.getItem(STORAGE_KEY);
    if (guardado) {
      const parsed = JSON.parse(guardado);
      if (Array.isArray(parsed)) {
        return parsed.map(normalizarProducto).filter((p) => p.nombre);
      }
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

// --- Modo noche ---
function actualizarBotonTema() {
  const esOscuro = document.documentElement.getAttribute("data-theme") === "dark";
  elBtnTema.textContent = esOscuro ? "☀️ Modo día" : "🌙 Modo noche";
  elBtnTema.setAttribute("aria-pressed", String(esOscuro));
}

function alternarTema() {
  const esOscuro = document.documentElement.getAttribute("data-theme") === "dark";
  const nuevoTema = esOscuro ? "light" : "dark";
  if (nuevoTema === "dark") {
    document.documentElement.setAttribute("data-theme", "dark");
  } else {
    document.documentElement.removeAttribute("data-theme");
  }
  try {
    localStorage.setItem(THEME_KEY, nuevoTema);
  } catch (err) {
    console.error("No se pudo guardar el tema:", err);
  }
  actualizarBotonTema();
}

// --- Utilidades de precios ---
function formatearPrecio(valor) {
  return `S/ ${Number(valor || 0).toFixed(2)}`;
}

function calcularGanancia(producto) {
  const ganancia = Number(producto.precioVenta) - Number(producto.precioCosto);
  const porcentaje =
    producto.precioCosto > 0 ? (ganancia / producto.precioCosto) * 100 : null;
  return { ganancia, porcentaje };
}

function formatearGanancia(producto) {
  const { ganancia, porcentaje } = calcularGanancia(producto);
  const signo = ganancia > 0 ? "+" : "";
  const pctTexto = porcentaje !== null ? ` (${porcentaje.toFixed(0)}%)` : "";
  return {
    texto: `${signo}${formatearPrecio(ganancia)}${pctTexto}`,
    clase:
      ganancia > 0
        ? "profit-positive"
        : ganancia < 0
        ? "profit-negative"
        : "profit-neutral"
  };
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
      case "venta-asc":
        return a.precioVenta - b.precioVenta;
      case "venta-desc":
        return b.precioVenta - a.precioVenta;
      case "costo-asc":
        return a.precioCosto - b.precioCosto;
      case "costo-desc":
        return b.precioCosto - a.precioCosto;
      case "ganancia-desc":
        return (b.precioVenta - b.precioCosto) - (a.precioVenta - a.precioCosto);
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

      const tdCosto = document.createElement("td");
      tdCosto.className = "text-right cost-cell";
      tdCosto.textContent = formatearPrecio(producto.precioCosto);

      const tdVenta = document.createElement("td");
      tdVenta.className = "text-right price-cell";
      tdVenta.textContent = formatearPrecio(producto.precioVenta);

      const tdGanancia = document.createElement("td");
      const infoGanancia = formatearGanancia(producto);
      tdGanancia.className = `text-right profit-cell ${infoGanancia.clase}`;
      tdGanancia.textContent = infoGanancia.texto;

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
      tr.appendChild(tdCosto);
      tr.appendChild(tdVenta);
      tr.appendChild(tdGanancia);
      tr.appendChild(tdAcciones);
      elLista.appendChild(tr);
    });
  }

  const totalCategorias = obtenerCategoriasUnicas().length;
  const promedioVenta =
    filtrados.length > 0
      ? filtrados.reduce((acc, item) => acc + Number(item.precioVenta), 0) / filtrados.length
      : 0;
  const promedioGanancia =
    filtrados.length > 0
      ? filtrados.reduce((acc, item) => acc + (Number(item.precioVenta) - Number(item.precioCosto)), 0) /
        filtrados.length
      : 0;

  elStatTotal.textContent = String(filtrados.length);
  elStatCategorias.textContent = String(totalCategorias);
  elStatPromedioVenta.textContent = formatearPrecio(promedioVenta);
  elStatPromedioGanancia.textContent = formatearPrecio(promedioGanancia);
}

// --- Modal Crear / Editar ---
function actualizarPreviewGanancia() {
  const costo = parseFloat(elInputCosto.value) || 0;
  const venta = parseFloat(elInputVenta.value) || 0;
  const info = formatearGanancia({ precioCosto: costo, precioVenta: venta });
  elPreviewGanancia.innerHTML = `Ganancia estimada: <strong class="${info.clase}">${info.texto}</strong>`;
}

function abrirModalNuevo() {
  elModalTitulo.textContent = "Nuevo producto";
  elForm.reset();
  elInputId.value = "";
  actualizarPreviewGanancia();
  elModal.showModal();
  elInputNombre.focus();
}

function abrirModalEditar(producto) {
  elModalTitulo.textContent = "Editar producto";
  elInputId.value = producto.id;
  elInputNombre.value = producto.nombre;
  elInputCategoria.value = producto.categoria;
  elInputUnidad.value = producto.unidad;
  elInputCosto.value = Number(producto.precioCosto).toFixed(2);
  elInputVenta.value = Number(producto.precioVenta).toFixed(2);
  actualizarPreviewGanancia();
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
  const precioCosto = parseFloat(elInputCosto.value);
  const precioVenta = parseFloat(elInputVenta.value);

  if (
    !nombre ||
    !categoria ||
    !unidad ||
    Number.isNaN(precioCosto) ||
    precioCosto < 0 ||
    Number.isNaN(precioVenta) ||
    precioVenta < 0
  ) {
    return;
  }

  if (id) {
    productos = productos.map((p) =>
      p.id === id ? { ...p, nombre, categoria, unidad, precioCosto, precioVenta } : p
    );
  } else {
    productos.push({
      id: generarId(),
      nombre,
      categoria,
      unidad,
      precioCosto,
      precioVenta
    });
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

// --- Importar CSV / XLSX / Notas ---
function limpiarNumero(valor) {
  if (typeof valor === "number") return Number.isFinite(valor) && valor >= 0 ? valor : NaN;
  if (valor === null || valor === undefined) return NaN;
  let texto = String(valor)
    .trim()
    .replace(/s\/\.?/gi, "")
    .replace(/[$€]/g, "")
    .replace(/\s+/g, "");

  if (!texto) return NaN;

  // Si usa coma decimal y no tiene punto (ej: 4,50 -> 4.50)
  if (texto.includes(",") && !texto.includes(".")) {
    texto = texto.replace(",", ".");
  } else if (texto.includes(",") && texto.includes(".")) {
    // Si la coma es separador de miles (ej: 1,250.50)
    if (texto.lastIndexOf(".") > texto.lastIndexOf(",")) {
      texto = texto.replace(/,/g, "");
    } else {
      texto = texto.replace(/\./g, "").replace(",", ".");
    }
  }

  const num = parseFloat(texto);
  return Number.isFinite(num) && num >= 0 ? num : NaN;
}

function normalizarEncabezado(texto) {
  return String(texto || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function parsearLineaCSV(linea, separador) {
  const resultado = [];
  let actual = "";
  let enComillas = false;

  for (let i = 0; i < linea.length; i++) {
    const char = linea[i];
    if (char === '"') {
      if (enComillas && linea[i + 1] === '"') {
        actual += '"';
        i++;
      } else {
        enComillas = !enComillas;
      }
    } else if (char === separador && !enComillas) {
      resultado.push(actual.trim());
      actual = "";
    } else {
      actual += char;
    }
  }
  resultado.push(actual.trim());
  return resultado;
}

function detectarSeparador(lineas) {
  const muestra = lineas.slice(0, 5);
  const candidatos = ["\t", ";", "|", ","];
  let mejor = ",";
  let maxScore = 0;

  for (const sep of candidatos) {
    const score = muestra.reduce((acc, l) => acc + (l.split(sep).length - 1), 0);
    if (score > maxScore) {
      maxScore = score;
      mejor = sep;
    }
  }
  return mejor;
}

function textoAFilas(texto) {
  const lineas = String(texto || "")
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lineas.length === 0) return [];

  const separador = detectarSeparador(lineas);
  return lineas.map((linea) => {
    if (separador === "," && !linea.includes(",") && linea.includes(" - ")) {
      return linea.split(" - ").map((c) => c.trim());
    }
    return parsearLineaCSV(linea, separador);
  });
}

function detectarMapaColumnas(fila) {
  const headers = fila.map(normalizarEncabezado);
  const mapa = {
    nombre: -1,
    categoria: -1,
    unidad: -1,
    costo: -1,
    venta: -1
  };

  headers.forEach((h, idx) => {
    if (mapa.nombre === -1 && /(producto|nombre|descripcion|item|articulo)/.test(h)) {
      mapa.nombre = idx;
    } else if (mapa.categoria === -1 && /(categoria|rubro|tipo|grupo)/.test(h)) {
      mapa.categoria = idx;
    } else if (mapa.unidad === -1 && /(unidad|medida|presentacion|envase)/.test(h)) {
      mapa.unidad = idx;
    } else if (mapa.costo === -1 && /(costo|compra|mayorista)/.test(h)) {
      mapa.costo = idx;
    } else if (mapa.venta === -1 && /(venta|publico|pvp|precio)/.test(h)) {
      mapa.venta = idx;
    }
  });

  const esEncabezado =
    mapa.nombre !== -1 || mapa.costo !== -1 || mapa.venta !== -1 || mapa.categoria !== -1;

  return { esEncabezado, mapa };
}

function convertirFilasAProductos(filas) {
  if (!Array.isArray(filas) || filas.length === 0) return [];

  const filasLimpias = filas
    .map((f) => (Array.isArray(f) ? f.map((c) => (c === null || c === undefined ? "" : String(c).trim())) : []))
    .filter((f) => f.some((c) => c !== ""));

  if (filasLimpias.length === 0) return [];

  const { esEncabezado, mapa } = detectarMapaColumnas(filasLimpias[0]);
  const datos = esEncabezado ? filasLimpias.slice(1) : filasLimpias;
  const resultado = [];

  for (const fila of datos) {
    let nombre = "";
    let categoria = "General";
    let unidad = "Unidad";
    let precioCosto = 0;
    let precioVenta = NaN;

    if (esEncabezado) {
      nombre = mapa.nombre !== -1 ? fila[mapa.nombre] || "" : fila[0] || "";
      categoria = mapa.categoria !== -1 && fila[mapa.categoria] ? fila[mapa.categoria] : "General";
      unidad = mapa.unidad !== -1 && fila[mapa.unidad] ? fila[mapa.unidad] : "Unidad";
      const costoRaw = mapa.costo !== -1 ? limpiarNumero(fila[mapa.costo]) : 0;
      const ventaRaw = mapa.venta !== -1 ? limpiarNumero(fila[mapa.venta]) : NaN;
      precioCosto = Number.isNaN(costoRaw) ? 0 : costoRaw;
      precioVenta = Number.isNaN(ventaRaw) ? precioCosto : ventaRaw;
    } else if (fila.length >= 5) {
      nombre = fila[0];
      categoria = fila[1] || "General";
      unidad = fila[2] || "Unidad";
      precioCosto = limpiarNumero(fila[3]);
      precioVenta = limpiarNumero(fila[4]);
    } else if (fila.length === 4) {
      nombre = fila[0];
      categoria = fila[1] || "General";
      precioCosto = limpiarNumero(fila[2]);
      precioVenta = limpiarNumero(fila[3]);
    } else if (fila.length === 3) {
      nombre = fila[0];
      precioCosto = limpiarNumero(fila[1]);
      precioVenta = limpiarNumero(fila[2]);
    } else if (fila.length === 2) {
      nombre = fila[0];
      precioCosto = 0;
      precioVenta = limpiarNumero(fila[1]);
    } else {
      continue;
    }

    if (!nombre || Number.isNaN(precioVenta)) continue;
    if (Number.isNaN(precioCosto)) precioCosto = 0;

    resultado.push({
      id: generarId(),
      nombre: nombre.trim(),
      categoria: categoria.trim() || "General",
      unidad: unidad.trim() || "Unidad",
      precioCosto,
      precioVenta
    });
  }

  return resultado;
}

function actualizarEstadoImportacion(lista, errorTexto = "") {
  productosPendientesImportar = lista;

  if (errorTexto) {
    elImportError.textContent = errorTexto;
    elImportError.classList.remove("hidden");
    elImportPreview.classList.add("hidden");
    elBtnConfirmarImportar.disabled = true;
    return;
  }

  elImportError.classList.add("hidden");

  if (lista.length > 0) {
    const ejemplos = lista
      .slice(0, 3)
      .map((p) => `${p.nombre} (Costo ${formatearPrecio(p.precioCosto)} → Venta ${formatearPrecio(p.precioVenta)})`)
      .join(" · ");
    const extra = lista.length > 3 ? ` y ${lista.length - 3} más` : "";
    elImportPreview.textContent = `Se detectaron ${lista.length} producto(s): ${ejemplos}${extra}.`;
    elImportPreview.classList.remove("hidden");
    elBtnConfirmarImportar.disabled = false;
  } else {
    elImportPreview.classList.add("hidden");
    elBtnConfirmarImportar.disabled = true;
  }
}

async function manejarArchivoImportar(event) {
  const archivo = event.target.files && event.target.files[0];
  if (!archivo) {
    actualizarEstadoImportacion([]);
    return;
  }

  const nombreArchivo = archivo.name.toLowerCase();

  try {
    let filas = [];

    if (nombreArchivo.endsWith(".xlsx") || nombreArchivo.endsWith(".xls")) {
      if (typeof XLSX === "undefined") {
        actualizarEstadoImportacion(
          [],
          "No se pudo cargar la librería para leer archivos Excel (.xlsx). Verifica tu conexión o guarda el archivo como CSV."
        );
        return;
      }
      const buffer = await archivo.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: "array" });
      const primeraHoja = workbook.SheetNames[0];
      if (!primeraHoja) {
        actualizarEstadoImportacion([], "El archivo Excel no contiene hojas.");
        return;
      }
      const hoja = workbook.Sheets[primeraHoja];
      filas = XLSX.utils.sheet_to_json(hoja, { header: 1, defval: "" });
    } else {
      const texto = await archivo.text();
      filas = textoAFilas(texto);
    }

    const detectados = convertirFilasAProductos(filas);
    if (detectados.length === 0) {
      actualizarEstadoImportacion(
        [],
        "No se encontraron productos válidos. Asegúrate de incluir al menos nombre y precio de venta."
      );
      return;
    }

    actualizarEstadoImportacion(detectados);
  } catch (err) {
    console.error("Error al leer archivo:", err);
    actualizarEstadoImportacion([], "Ocurrió un error al leer el archivo seleccionado.");
  }
}

function manejarNotasImportar() {
  const texto = elInputNotas.value.trim();
  if (!texto) {
    actualizarEstadoImportacion([]);
    return;
  }
  const filas = textoAFilas(texto);
  const detectados = convertirFilasAProductos(filas);
  if (detectados.length === 0) {
    actualizarEstadoImportacion(
      [],
      "No se reconocieron productos. Usa formato: Nombre, Costo, Venta (o Nombre, Categoría, Unidad, Costo, Venta)."
    );
    return;
  }
  actualizarEstadoImportacion(detectados);
}

function cambiarTabImportar(tabNombre) {
  elTabBtns.forEach((btn) => {
    const activo = btn.dataset.tab === tabNombre;
    btn.classList.toggle("active", activo);
    btn.setAttribute("aria-selected", String(activo));
  });

  elTabArchivo.classList.toggle("hidden", tabNombre !== "archivo");
  elTabNotas.classList.toggle("hidden", tabNombre !== "notas");

  if (tabNombre === "notas") {
    manejarNotasImportar();
  } else if (elInputArchivo.files && elInputArchivo.files[0]) {
    manejarArchivoImportar({ target: elInputArchivo });
  } else {
    actualizarEstadoImportacion([]);
  }
}

function abrirModalImportar() {
  elFormImportar.reset();
  elInputArchivo.value = "";
  elInputNotas.value = "";
  actualizarEstadoImportacion([]);
  cambiarTabImportar("archivo");
  elModalImportar.showModal();
}

function confirmarImportacion(event) {
  event.preventDefault();
  if (productosPendientesImportar.length === 0) return;

  const modo = elModoImportar.value;
  if (modo === "reemplazar") {
    if (!confirm(`¿Reemplazar tu lista actual por los ${productosPendientesImportar.length} productos importados?`)) {
      return;
    }
    productos = productosPendientesImportar;
  } else {
    productos = [...productos, ...productosPendientesImportar];
  }

  guardarProductos();
  elModalImportar.close();
  renderizar();
}

// --- Exportar / Plantilla CSV ---
function escaparCSV(valor) {
  const texto = String(valor ?? "");
  if (/[",\n;]/.test(texto)) {
    return `"${texto.replace(/"/g, '""')}"`;
  }
  return texto;
}

function descargarArchivo(contenido, nombreArchivo, tipoMime) {
  const blob = new Blob(["\uFEFF" + contenido], { type: tipoMime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nombreArchivo;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function exportarCSV() {
  const encabezados = ["Producto", "Categoría", "Unidad", "Precio Costo", "Precio Venta", "Ganancia"];
  const filas = productos.map((p) => {
    const ganancia = (Number(p.precioVenta) - Number(p.precioCosto)).toFixed(2);
    return [
      escaparCSV(p.nombre),
      escaparCSV(p.categoria),
      escaparCSV(p.unidad),
      Number(p.precioCosto).toFixed(2),
      Number(p.precioVenta).toFixed(2),
      ganancia
    ].join(",");
  });

  const csv = [encabezados.join(","), ...filas].join("\n");
  descargarArchivo(csv, "lista-precios-tienda.csv", "text/csv;charset=utf-8;");
}

function descargarPlantillaCSV() {
  const ejemplo = [
    "Producto,Categoría,Unidad,Precio Costo,Precio Venta",
    "Arroz extra Costeño,Abarrotes,Kg,3.80,4.80",
    "Leche evaporada Gloria 400g,Lácteos,Lata,3.40,4.20",
    "Gaseosa Inca Kola 1.5L,Bebidas,Botella,5.50,7.00"
  ].join("\n");
  descargarArchivo(ejemplo, "plantilla-productos.csv", "text/csv;charset=utf-8;");
}

// --- Eventos ---
elBtnTema.addEventListener("click", alternarTema);
document.getElementById("btn-nuevo").addEventListener("click", abrirModalNuevo);
document.getElementById("btn-cerrar-modal").addEventListener("click", () => elModal.close());
document.getElementById("btn-cancelar").addEventListener("click", () => elModal.close());
elInputCosto.addEventListener("input", actualizarPreviewGanancia);
elInputVenta.addEventListener("input", actualizarPreviewGanancia);
elForm.addEventListener("submit", guardarDesdeFormulario);

document.getElementById("btn-importar").addEventListener("click", abrirModalImportar);
document.getElementById("btn-cerrar-importar").addEventListener("click", () => elModalImportar.close());
document.getElementById("btn-cancelar-importar").addEventListener("click", () => elModalImportar.close());
document.getElementById("btn-plantilla-csv").addEventListener("click", descargarPlantillaCSV);
elInputArchivo.addEventListener("change", manejarArchivoImportar);
elInputNotas.addEventListener("input", manejarNotasImportar);
elFormImportar.addEventListener("submit", confirmarImportacion);
elTabBtns.forEach((btn) => {
  btn.addEventListener("click", () => cambiarTabImportar(btn.dataset.tab));
});

document.getElementById("btn-exportar-csv").addEventListener("click", exportarCSV);
document.getElementById("btn-restaurar").addEventListener("click", restaurarEjemplos);
elBusqueda.addEventListener("input", renderizar);
elFiltroCategoria.addEventListener("change", renderizar);
elOrdenar.addEventListener("change", renderizar);

actualizarBotonTema();
renderizar();
