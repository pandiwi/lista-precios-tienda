import {
  generarId,
  fechaHoyISO,
  fechaHaceDiasISO,
  formatearFechaCorta,
  normalizarFechaISO,
  formatearHora12h,
  redondearMoneda,
  redondearA,
  formatearCantidad,
  normalizarBusqueda,
  escaparCSV,
  descargarArchivo
} from "./js/utils.js";
import {
  setQuotaErrorHandler,
  safeSetJSON,
  registrarRespaldoAhora,
  obtenerInfoRespaldo,
  posponerAvisoRespaldo,
  debeMostrarAvisoRespaldo,
  calcularUsoAlmacenamientoKB
} from "./js/storage.js";
import { crearToastController } from "./js/undo.js";
import {
  METODOS_BASE,
  METODOS_TODOS,
  normalizarPagosMixtos,
  totalAbonadoVenta,
  saldoPendienteVenta,
  calcularDistribucionMetodosVenta,
  formatearResumenPagosVenta
} from "./js/pagos.js";
import {
  cargarEstadoCaja,
  guardarEstadoCaja,
  normalizarEstadoCaja,
  calcularArqueoDia,
  construirTextoCierreCaja
} from "./js/caja.js";
import {
  obtenerProveedoresUnicos,
  agruparReposicionPorProveedor,
  construirTextoPedidoProveedor,
  construirTextoPedidoAgrupado
} from "./js/proveedores.js";
import {
  generarTicketPNGBlob,
  compartirTicketBlob,
  descargarTicketBlob,
  imprimirTicket
} from "./js/ticket.js";

const STORAGE_KEY = "lista_precios_tienda_v1";
const CUENTA_KEY = "lista_precios_cuenta_v1";
const CUENTAS_KEY = "lista_precios_cuentas_v2";
const VENTAS_KEY = "lista_precios_ventas_v1";
const CLIENTES_KEY = "lista_precios_clientes_v1";
const SETTINGS_KEY = "lista_precios_ajustes_v1";
const THEME_KEY = "lista_precios_tema";

const DEFAULT_SETTINGS = {
  nombreTienda: "PrecioTienda",
  moneda: "S/",
  margenAlerta: 15,
  recargoHelada: 0.2
};

const SVG_PLUS =
  '<svg class="ico ico-sm" viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>';
const SVG_EDIT =
  '<svg class="ico ico-sm" viewBox="0 0 24 24"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>';
const SVG_TRASH =
  '<svg class="ico ico-sm" viewBox="0 0 24 24"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>';
const SVG_MSG =
  '<svg class="ico ico-sm" viewBox="0 0 24 24"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg>';
const SVG_STAR =
  '<svg class="ico ico-sm" viewBox="0 0 24 24"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';
const SVG_COPY =
  '<svg class="ico ico-sm" viewBox="0 0 24 24"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>';
const SVG_SNOWFLAKE =
  '<svg class="ico ico-sm" viewBox="0 0 24 24"><line x1="2" x2="22" y1="12" y2="12"/><line x1="12" x2="12" y1="2" y2="22"/><path d="m20 16-4-4 4-4"/><path d="m4 8 4 4-4 4"/><path d="m16 4-4 4-4-4"/><path d="m8 20 4-4 4 4"/></svg>';
const SVG_UNDO =
  '<svg class="ico ico-sm" viewBox="0 0 24 24"><path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/></svg>';

const PRODUCTOS_EJEMPLO = [
  { id: "1", nombre: "Arroz extra Costeño", categoria: "Abarrotes", unidad: "Kg", precioCosto: 3.80, precioVenta: 4.80, precioMayor: 4.40, cantidadMayor: 5, stock: 18, stockMinimo: 5, codigo: "7750243001012", favorito: true },
  { id: "2", nombre: "Azúcar rubia Cartavio", categoria: "Abarrotes", unidad: "Kg", precioCosto: 3.10, precioVenta: 3.90, precioMayor: 3.60, cantidadMayor: 5, stock: 4, stockMinimo: 5, codigo: "7750243001029", favorito: true },
  { id: "3", nombre: "Aceite vegetal Primor 1L", categoria: "Abarrotes", unidad: "Botella", precioCosto: 7.90, precioVenta: 9.50, precioMayor: 8.90, cantidadMayor: 6, stock: 10, stockMinimo: 4, codigo: "", favorito: false },
  { id: "4", nombre: "Leche evaporada Gloria 400g", categoria: "Lácteos", unidad: "Lata", precioCosto: 3.40, precioVenta: 4.20, precioMayor: 3.90, cantidadMayor: 6, stock: 24, stockMinimo: 6, codigo: "7751271001014", favorito: true },
  { id: "5", nombre: "Yogurt natural Laive 1L", categoria: "Lácteos", unidad: "Botella", precioCosto: 5.80, precioVenta: 7.50, precioMayor: null, cantidadMayor: 6, stock: 3, stockMinimo: 4, codigo: "", favorito: false },
  { id: "6", nombre: "Pan de molde blanco", categoria: "Panadería", unidad: "Bolsa", precioCosto: 4.90, precioVenta: 6.20, precioMayor: null, cantidadMayor: 6, stock: null, stockMinimo: 5, codigo: "", favorito: false },
  { id: "7", nombre: "Gaseosa Inca Kola 1.5L", categoria: "Bebidas", unidad: "Botella", precioCosto: 5.50, precioVenta: 7.00, precioMayor: 6.50, cantidadMayor: 6, stock: 12, stockMinimo: 6, codigo: "", favorito: true },
  { id: "8", nombre: "Agua sin gas San Luis 625ml", categoria: "Bebidas", unidad: "Botella", precioCosto: 1.20, precioVenta: 2.00, precioMayor: 1.60, cantidadMayor: 12, stock: 2, stockMinimo: 6, codigo: "", favorito: false },
  { id: "9", nombre: "Detergente Ariel 800g", categoria: "Limpieza", unidad: "Bolsa", precioCosto: 9.60, precioVenta: 11.90, precioMayor: null, cantidadMayor: 6, stock: 7, stockMinimo: 3, codigo: "", favorito: false },
  { id: "10", nombre: "Jabón líquido para platos 500ml", categoria: "Limpieza", unidad: "Botella", precioCosto: 4.10, precioVenta: 5.50, precioMayor: null, cantidadMayor: 6, stock: null, stockMinimo: 5, codigo: "", favorito: false }
];

let ajustes = cargarAjustes();
let productos = cargarProductos();
let estadoCuentas = cargarCuentas();
let ventas = cargarVentas();
let clientes = cargarClientes();
let estadoCaja = cargarEstadoCaja();
let fechaCajaActual = fechaHoyISO();
let filtroActual = "todas"; // "todas" | "__favoritos__" | "__stock_bajo__" | "__por_vencer__" | nombre categoria
let vistaActual = "catalogo";
let periodoResumen = "hoy"; // "hoy" | "ayer" | "7dias" | "mes" | "todo"
let ordenMasVendidos = "unidades"; // "unidades" | "monto"
let fiadoPickerAbiertoId = null;
let ventaDetalleActualId = null;
let clienteDetalleActualId = null;
let productosPendientesImportar = [];
let ajustesStockPendientes = [];
let mostrarFavoritosLista = false;
let modoSeleccion = false;
let seleccionados = new Set();

// Escáner estado
let scannerStream = null;
let scannerRafId = null;
let scannerCallback = null;

// Navegación
const elNavBtns = document.querySelectorAll("[data-view]");
const elViews = {
  catalogo: document.getElementById("view-catalogo"),
  lista: document.getElementById("view-lista"),
  clientes: document.getElementById("view-clientes"),
  resumen: document.getElementById("view-resumen"),
  datos: document.getElementById("view-datos"),
  ajustes: document.getElementById("view-ajustes")
};
const elBadgeDesktop = document.getElementById("badge-lista-desktop");
const elBadgeMobile = document.getElementById("badge-lista-mobile");
const elBadgeClientesDesktop = document.getElementById("badge-clientes-desktop");
const elBadgeClientesMobile = document.getElementById("badge-clientes-mobile");
const elFabNuevo = document.getElementById("btn-fab-nuevo");

// Header y tema
const elHeaderStoreName = document.getElementById("header-store-name");
const elBtnTema = document.getElementById("btn-tema");
const elIcoLuna = document.getElementById("ico-luna");
const elIcoSol = document.getElementById("ico-sol");
const elThemeOpts = document.querySelectorAll("[data-theme-choice]");

// Catálogo
const elBusqueda = document.getElementById("busqueda");
const elOrdenar = document.getElementById("ordenar");
const elChipsCategorias = document.getElementById("chips-categorias");
const elListaTabla = document.getElementById("lista-productos");
const elListaCards = document.getElementById("lista-cards");
const elSinResultados = document.getElementById("sin-resultados");
const elStatTotal = document.getElementById("stat-total");
const elStatStockBajo = document.getElementById("stat-stock-bajo");
const elStatCuentaTotal = document.getElementById("stat-cuenta-total");

// Selección múltiple
const elBtnModoSeleccion = document.getElementById("btn-modo-seleccion");
const elBulkBar = document.getElementById("bulk-bar");
const elBulkCount = document.getElementById("bulk-count");
const elBulkDelLabel = document.getElementById("bulk-del-label");
const elBtnBulkEliminar = document.getElementById("btn-bulk-eliminar");

// Lista / Cuentita
const elCuentasTabs = document.getElementById("cuentas-tabs");
const elCuentaResumenRapido = document.getElementById("cuenta-resumen-rapido");
const elCuentaRapidoTotal = document.getElementById("cuenta-rapido-total");
const elCuentaRapidoMeta = document.getElementById("cuenta-rapido-meta");
const elBtnIrACobrar = document.getElementById("btn-ir-a-cobrar");
const elCuentaResumenCard = document.getElementById("cuenta-resumen-card");
const elCuentaCliente = document.getElementById("cuenta-cliente");
const elCuentaBuscar = document.getElementById("cuenta-buscar");
const elCuentaSugerencias = document.getElementById("cuenta-sugerencias");
const elBtnToggleFavoritosLista = document.getElementById("btn-toggle-favoritos-lista");
const elCuentaItems = document.getElementById("cuenta-items");
const elCuentaVacia = document.getElementById("cuenta-vacia");
const elCuentaContadorItems = document.getElementById("cuenta-contador-items");
const elCuentaSubtotalBruto = document.getElementById("cuenta-subtotal-bruto");
const elCuentaDescTipo = document.getElementById("cuenta-descuento-tipo");
const elCuentaDescValor = document.getElementById("cuenta-descuento-valor");
const elCuentaTotalCobrar = document.getElementById("cuenta-total-cobrar");
const elCuentaTotalUnidades = document.getElementById("cuenta-total-unidades");
const elCuentaTotalGanancia = document.getElementById("cuenta-total-ganancia");
const elCuentaMetodos = document.querySelectorAll("#cuenta-metodos .pay-chip");
const elCuentaVueltoBox = document.getElementById("cuenta-vuelto-box");
const elCuentaPagoCon = document.getElementById("cuenta-pago-con");
const elCuentaVuelto = document.getElementById("cuenta-vuelto");
const elCuentaAbonoBox = document.getElementById("cuenta-abono-box");
const elCuentaAbonoInicial = document.getElementById("cuenta-abono-inicial");
const elCuentaAbonoMetodo = document.getElementById("cuenta-abono-metodo");
const elCuentaAbonoResta = document.getElementById("cuenta-abono-resta");
const elCuentaFechaBox = document.getElementById("cuenta-fecha-pasada-box");
const elCuentaFechaSummary = document.getElementById("cuenta-fecha-pasada-summary");
const elCuentaFechaCustom = document.getElementById("cuenta-fecha-custom");
const elCuentaHoraCustom = document.getElementById("cuenta-hora-custom");
const elBtnLimpiarFechaCuenta = document.getElementById("btn-limpiar-fecha-cuenta");
const elFormItemManual = document.getElementById("form-item-manual");
const elManualNombre = document.getElementById("manual-nombre");
const elManualCantidad = document.getElementById("manual-cantidad");
const elManualPrecio = document.getElementById("manual-precio");

// Resumen
const elResumenPeriodoBtns = document.querySelectorAll("#resumen-periodo-tabs .period-opt");
const elResLabelVendido = document.getElementById("res-label-vendido");
const elResLabelGanancia = document.getElementById("res-label-ganancia");
const elResLabelVentas = document.getElementById("res-label-ventas");
const elResTituloVentas = document.getElementById("res-titulo-ventas");
const elResVendidoHoy = document.getElementById("res-vendido-hoy");
const elResGananciaHoy = document.getElementById("res-ganancia-hoy");
const elResVentasCount = document.getElementById("res-ventas-count");
const elResStockBajo = document.getElementById("res-stock-bajo");
const elResAlertaDesc = document.getElementById("res-alerta-desc");
const elResumenMetodosHoy = document.getElementById("resumen-metodos-hoy");
const elResumenVentasLista = document.getElementById("resumen-ventas-lista");
const elResumenFiadosTotal = document.getElementById("resumen-fiados-total");
const elResumenFiadosLista = document.getElementById("resumen-fiados-lista");
const elResTituloTop = document.getElementById("res-titulo-top");
const elTopSortBtns = document.querySelectorAll("[data-top-sort]");
const elResumenMasVendidos = document.getElementById("resumen-mas-vendidos");
const elResInvConteo = document.getElementById("res-inv-conteo");
const elResInvCosto = document.getElementById("res-inv-costo");
const elResInvVenta = document.getElementById("res-inv-venta");
const elResInvGanancia = document.getElementById("res-inv-ganancia");
const elResInvNota = document.getElementById("res-inv-nota");
const elResVencBadge = document.getElementById("res-venc-badge");
const elResumenVencimientos = document.getElementById("resumen-vencimientos");
const elResumenReposicion = document.getElementById("resumen-reposicion");
const elResumenCategoriasLista = document.getElementById("resumen-categorias-lista");
const elResumenAlertas = document.getElementById("resumen-alertas");

// Ajustes
const elFormAjustes = document.getElementById("form-ajustes");
const elAjusteNombre = document.getElementById("ajuste-nombre-tienda");
const elAjusteMoneda = document.getElementById("ajuste-moneda");
const elAjusteMargen = document.getElementById("ajuste-margen-alerta");
const elAjusteRecargoHelada = document.getElementById("ajuste-recargo-helada");
const elAjusteConteoInfo = document.getElementById("ajuste-conteo-info");

// Modal producto
const elModal = document.getElementById("modal-producto");
const elModalTitulo = document.getElementById("modal-titulo");
const elForm = document.getElementById("form-producto");
const elInputId = document.getElementById("producto-id");
const elInputNombre = document.getElementById("producto-nombre");
const elDuplicadoAviso = document.getElementById("producto-duplicado-aviso");
const elDuplicadoTexto = document.getElementById("producto-duplicado-texto");
const elBtnDuplicadoEditar = document.getElementById("btn-duplicado-editar");
const elBtnDuplicadoRestock = document.getElementById("btn-duplicado-restock");
const elInputCategoria = document.getElementById("producto-categoria");
const elInputCategoriaNueva = document.getElementById("producto-categoria-nueva");
const elInputUnidad = document.getElementById("producto-unidad");
const elInputUnidadNueva = document.getElementById("producto-unidad-nueva");
const elInputCosto = document.getElementById("producto-costo");
const elInputVenta = document.getElementById("producto-venta");
const elInputMayor = document.getElementById("producto-mayor");
const elInputCantMayor = document.getElementById("producto-cant-mayor");
const elInputStock = document.getElementById("producto-stock");
const elInputStockMin = document.getElementById("producto-stock-min");
const elGrupoHelada = document.getElementById("grupo-helada");
const elInputRecargoHelada = document.getElementById("producto-recargo-helada");
const elPreviewHelada = document.getElementById("preview-helada");
const elHeladaChips = document.querySelectorAll("[data-helada]");
const elInputVencimiento = document.getElementById("producto-vencimiento");
const elInputProveedor = document.getElementById("producto-proveedor");
const elInputCodigo = document.getElementById("producto-codigo");
const elInputFavorito = document.getElementById("producto-favorito");
const elPreviewGanancia = document.getElementById("preview-ganancia");
const elMarginChips = document.querySelectorAll(".margin-chip[data-margin]");

// Modal edición rápida
const elModalRapido = document.getElementById("modal-rapido");
const elFormRapido = document.getElementById("form-rapido");
const elRapidoTitulo = document.getElementById("rapido-titulo");
const elRapidoId = document.getElementById("rapido-id");
const elRapidoCosto = document.getElementById("rapido-costo");
const elRapidoVenta = document.getElementById("rapido-venta");
const elRapidoStock = document.getElementById("rapido-stock");
const elRapidoSumarStock = document.getElementById("rapido-sumar-stock");
const elBtnRapidoSumar = document.getElementById("btn-rapido-sumar");
const elRapidoStockHint = document.getElementById("rapido-stock-hint");
const elRestockChips = document.querySelectorAll("[data-restock]");

// Modal lote
const elModalLote = document.getElementById("modal-lote");
const elFormLote = document.getElementById("form-lote");
const elLoteCategoria = document.getElementById("lote-categoria");
const elLoteCampo = document.getElementById("lote-campo");
const elLoteTipo = document.getElementById("lote-tipo");
const elLoteValor = document.getElementById("lote-valor");
const elLoteRedondeo = document.getElementById("lote-redondeo");
const elLotePreview = document.getElementById("lote-preview");

// Modal por monto / granel
const elModalMonto = document.getElementById("modal-monto");
const elFormMonto = document.getElementById("form-monto");
const elMontoModalTitulo = document.getElementById("monto-modal-titulo");
const elMontoItemId = document.getElementById("monto-item-id");
const elMontoInfo = document.getElementById("monto-producto-info");
const elGranelPesosWrap = document.getElementById("granel-pesos-wrap");
const elGranelPesoInputGroup = document.getElementById("granel-peso-input-group");
const elGranelPesoLabel = document.getElementById("granel-peso-label");
const elGranelGramos = document.getElementById("granel-gramos");
const elGranelUnidadBtns = document.querySelectorAll("[data-granel-unidad]");
const elGranelMontosBtns = document.querySelectorAll("[data-granel-monto]");
const elMontoValor = document.getElementById("monto-valor");
const elMontoPreview = document.getElementById("monto-preview");

// Modal fiado pasado
const elBtnNuevoFiadoPasado = document.getElementById("btn-nuevo-fiado-pasado");
const elBtnClienteFiadoPasado = document.getElementById("btn-cliente-fiado-pasado");
const elModalFiadoPasado = document.getElementById("modal-fiado-pasado");
const elFormFiadoPasado = document.getElementById("form-fiado-pasado");
const elFiadoPasadoCliente = document.getElementById("fiado-pasado-cliente");
const elDatalistClientesFiado = document.getElementById("datalist-clientes-fiado");
const elFiadoPasadoFecha = document.getElementById("fiado-pasado-fecha");
const elFiadoPasadoHora = document.getElementById("fiado-pasado-hora");
const elFiadoPasadoMonto = document.getElementById("fiado-pasado-monto");
const elFiadoPasadoAbono = document.getElementById("fiado-pasado-abono");
const elFiadoPasadoAbonoMetodo = document.getElementById("fiado-pasado-abono-metodo");
const elFiadoPasadoDetalle = document.getElementById("fiado-pasado-detalle");
const elFiadoPasadoPreview = document.getElementById("fiado-pasado-preview");

// Modal escáner
const elModalScanner = document.getElementById("modal-scanner");
const elScannerVideo = document.getElementById("scanner-video");
const elScannerEstado = document.getElementById("scanner-estado");
const elScannerManualInput = document.getElementById("scanner-manual-input");

// Importar / Respaldo
const elFormImportar = document.getElementById("form-importar");
const elInputArchivo = document.getElementById("input-archivo");
const elInputNotas = document.getElementById("input-notas");
const elGrupoModoImportar = document.getElementById("grupo-modo-importar");
const elModoImportar = document.getElementById("modo-importar");
const elGrupoModoStock = document.getElementById("grupo-modo-stock");
const elModoStockImportar = document.getElementById("modo-stock-importar");
const elImportPreview = document.getElementById("import-preview");
const elImportStockPreview = document.getElementById("import-stock-preview");
const elImportCostAlerts = document.getElementById("import-cost-alerts");
const elImportError = document.getElementById("import-error");
const elBtnConfirmarImportar = document.getElementById("btn-confirmar-importar");
const elTabBtns = document.querySelectorAll(".tab-btn");
const elTabArchivo = document.getElementById("tab-archivo");
const elTabNotas = document.getElementById("tab-notas");
const elInputRespaldoJson = document.getElementById("input-respaldo-json");

// Detalle de venta / Fiado y Clientes registrados
const elCuentaClientesSug = document.getElementById("cuenta-clientes-sugerencias");
const elBtnAbrirClientes = document.getElementById("btn-abrir-clientes");
const elBtnResumenClientes = document.getElementById("btn-resumen-clientes");
const elModalDetalleVenta = document.getElementById("modal-detalle-venta");
const elDetalleVentaTitulo = document.getElementById("detalle-venta-titulo");
const elDetalleVentaCliente = document.getElementById("detalle-venta-cliente");
const elDetalleVentaEstado = document.getElementById("detalle-venta-estado");
const elDetalleVentaFecha = document.getElementById("detalle-venta-fecha");
const elDetalleVentaTelefono = document.getElementById("detalle-venta-telefono");
const elDetalleVentaItems = document.getElementById("detalle-venta-items");
const elDetalleVentaTotales = document.getElementById("detalle-venta-totales");
const elDetalleVentaAbonos = document.getElementById("detalle-venta-abonos");
const elDetalleVentaFiadoBar = document.getElementById("detalle-venta-fiado-bar");
const elDetalleAbonoMonto = document.getElementById("detalle-abono-monto");
const elDetalleAbonarBtns = document.querySelectorAll("[data-detalle-abonar]");
const elDetalleVentaCancelarLabel = document.getElementById("detalle-venta-cancelar-label");
const elDetallePagarBtns = document.querySelectorAll("[data-detalle-pagar]");
const elBtnDetalleVentaWa = document.getElementById("btn-detalle-venta-wa");
const elBtnDetalleVentaAnular = document.getElementById("btn-detalle-venta-anular");

const elModalClientes = document.getElementById("modal-clientes");
const elClientesModalTitulo = document.getElementById("clientes-modal-titulo");
const elClientesVistaLista = document.getElementById("clientes-vista-lista");
const elClientesVistaDetalle = document.getElementById("clientes-vista-detalle");
const elFormCliente = document.getElementById("form-cliente");
const elClienteId = document.getElementById("cliente-id");
const elClienteNombre = document.getElementById("cliente-nombre");
const elClienteTelefono = document.getElementById("cliente-telefono");
const elClienteNota = document.getElementById("cliente-nota");
const elBtnGuardarCliente = document.getElementById("btn-guardar-cliente");
const elBtnCancelarEdicionCliente = document.getElementById("btn-cancelar-edicion-cliente");
const elClientesBuscar = document.getElementById("clientes-buscar");
const elClientesLista = document.getElementById("clientes-lista");
const elBtnClienteVolver = document.getElementById("btn-cliente-volver");
const elBtnClienteDetalleUsar = document.getElementById("btn-cliente-detalle-usar");
const elBtnClienteDetalleWa = document.getElementById("btn-cliente-detalle-wa");
const elClienteDetalleNombre = document.getElementById("cliente-detalle-nombre");
const elClienteDetalleInfo = document.getElementById("cliente-detalle-info");
const elClienteDetalleDeuda = document.getElementById("cliente-detalle-deuda");
const elClienteDetalleTotal = document.getElementById("cliente-detalle-total");
const elClienteDetalleCompras = document.getElementById("cliente-detalle-compras");
const elClienteDetalleCobrarBar = document.getElementById("cliente-detalle-cobrar-bar");
const elClienteAbonoMonto = document.getElementById("cliente-abono-monto");
const elClienteAbonarBtns = document.querySelectorAll("[data-cliente-abonar]");
const elClienteDetalleCobrarLabel = document.getElementById("cliente-detalle-cobrar-label");
const elClienteCobrarTodoBtns = document.querySelectorAll("[data-cliente-cobrar-todo]");
const elClienteDetalleVentas = document.getElementById("cliente-detalle-ventas");

// Sección Clientes (vista completa v2.7.0)
const elBtnToggleFormCliente = document.getElementById("btn-toggle-form-cliente");
const elBtnCerrarFormCliente = document.getElementById("btn-cerrar-form-cliente");
const elBtnClientesFiadoPasado = document.getElementById("btn-clientes-fiado-pasado");
const elClientesKpiTotal = document.getElementById("clientes-kpi-total");
const elClientesKpiDeudores = document.getElementById("clientes-kpi-deudores");
const elClientesKpiFiado = document.getElementById("clientes-kpi-fiado");
const elClientesFormCard = document.getElementById("clientes-form-card");
const elFormClienteSeccion = document.getElementById("form-cliente-seccion");
const elSecClienteFormTitulo = document.getElementById("sec-cliente-form-titulo");
const elSecClienteId = document.getElementById("sec-cliente-id");
const elSecClienteNombre = document.getElementById("sec-cliente-nombre");
const elSecClienteTelefono = document.getElementById("sec-cliente-telefono");
const elSecClienteEtiqueta = document.getElementById("sec-cliente-etiqueta");
const elSecClienteTope = document.getElementById("sec-cliente-tope");
const elSecClienteNota = document.getElementById("sec-cliente-nota");
const elBtnSecGuardarCliente = document.getElementById("btn-sec-guardar-cliente");
const elBtnSecCancelarCliente = document.getElementById("btn-sec-cancelar-cliente");
const elClientesSecBuscar = document.getElementById("clientes-sec-buscar");
const elClientesSecOrden = document.getElementById("clientes-sec-orden");
const elClientesSecFiltros = document.getElementById("clientes-sec-filtros");
const elClientesSeccionLista = document.getElementById("clientes-seccion-lista");

// Modal Pegar Cuentita / Lista (v2.8.0)
const elBtnAbrirPegarLista = document.getElementById("btn-abrir-pegar-lista");
const elModalPegarCuentita = document.getElementById("modal-pegar-cuentita");
const elPegarListaTexto = document.getElementById("pegar-lista-texto");
const elPegarListaClienteBanner = document.getElementById("pegar-lista-cliente-banner");
const elPegarListaPreview = document.getElementById("pegar-lista-preview");
const elBtnConfirmarPegarLista = document.getElementById("btn-confirmar-pegar-lista");

// Modal Editar Venta / Cuenta Pasada (v2.9.0)
const elBtnDetalleVentaEditar = document.getElementById("btn-detalle-venta-editar");
const elModalEditarVenta = document.getElementById("modal-editar-venta");
const elFormEditarVenta = document.getElementById("form-editar-venta");
const elEditarVentaId = document.getElementById("editar-venta-id");
const elEditarVentaCliente = document.getElementById("editar-venta-cliente");
const elEditarVentaFecha = document.getElementById("editar-venta-fecha");
const elEditarVentaHora = document.getElementById("editar-venta-hora");
const elEditarVentaItems = document.getElementById("editar-venta-items");
const elEditarVentaDescuento = document.getElementById("editar-venta-descuento");
const elEditarVentaPreview = document.getElementById("editar-venta-preview");
const elBtnEditarVentaAddItem = document.getElementById("btn-editar-venta-add-item");

// Modal Gestionar / Editar Categorías (v2.10.0)
const elBtnGestionarCategorias = document.getElementById("btn-gestionar-categorias");
const elModalCategorias = document.getElementById("modal-categorias");
const elCategoriasEditorLista = document.getElementById("categorias-editor-lista");
const elDatalistCategoriasBase = document.getElementById("datalist-categorias-base");

// Elementos v3.0.0 (Respaldo, Pago mixto, Caja diaria, Proveedores, Ticket)
const elBackupBanner = document.getElementById("backup-reminder-banner");
const elBackupBannerText = document.getElementById("backup-reminder-text");
const elBtnBannerRespaldo = document.getElementById("btn-banner-respaldo");
const elBtnBannerRespaldoCerrar = document.getElementById("btn-banner-respaldo-cerrar");
const elBackupStatusInfo = document.getElementById("backup-status-info");

const elCuentaMixtoBox = document.getElementById("cuenta-mixto-box");
const elCuentaMixtoM1 = document.getElementById("cuenta-mixto-m1");
const elCuentaMixtoV1 = document.getElementById("cuenta-mixto-v1");
const elCuentaMixtoM2 = document.getElementById("cuenta-mixto-m2");
const elCuentaMixtoV2 = document.getElementById("cuenta-mixto-v2");
const elCuentaMixtoLabel = document.getElementById("cuenta-mixto-label");
const elCuentaMixtoEstado = document.getElementById("cuenta-mixto-estado");

const elBtnCuentaTicketPng = document.getElementById("btn-cuenta-ticket-png");
const elBtnDetalleVentaTicket = document.getElementById("btn-detalle-venta-ticket");
const elModalTicket = document.getElementById("modal-ticket");
const elTicketPreviewImg = document.getElementById("ticket-preview-img");
const elBtnCerrarTicket = document.getElementById("btn-cerrar-ticket");
const elBtnTicketCompartir = document.getElementById("btn-ticket-compartir");
const elBtnTicketGuardar = document.getElementById("btn-ticket-guardar");
const elBtnTicketImprimir = document.getElementById("btn-ticket-imprimir");
let ticketActualDatos = null;
let ticketActualBlob = null;
let ticketActualUrl = "";

const elCajaFechaInput = document.getElementById("caja-fecha-input");
const elBtnCajaWhatsapp = document.getElementById("btn-caja-whatsapp");
const elCajaMontoInicial = document.getElementById("caja-monto-inicial");
const elBtnGuardarApertura = document.getElementById("btn-guardar-apertura");
const elCajaEfectivoEsperado = document.getElementById("caja-efectivo-esperado");
const elCajaGastosTotal = document.getElementById("caja-gastos-total");
const elCajaGananciaNeta = document.getElementById("caja-ganancia-neta");
const elCajaDesgloseMini = document.getElementById("caja-desglose-mini");
const elFormNuevoGasto = document.getElementById("form-nuevo-gasto");
const elGastoConcepto = document.getElementById("gasto-concepto");
const elGastoMonto = document.getElementById("gasto-monto");
const elGastoCategoria = document.getElementById("gasto-categoria");
const elGastoMetodo = document.getElementById("gasto-metodo");
const elCajaGastosLista = document.getElementById("caja-gastos-lista");
const elCajaMontoContado = document.getElementById("caja-monto-contado");
const elBtnGuardarArqueo = document.getElementById("btn-guardar-arqueo");
const elCajaArqueoResultado = document.getElementById("caja-arqueo-resultado");
const elDatalistProveedores = document.getElementById("datalist-proveedores");

// Toast (con soporte para Deshacer)
const elToast = document.getElementById("toast");
const toastCtrl = crearToastController(elToast);

function mostrarToast(mensaje, opciones = null) {
  toastCtrl.mostrar(mensaje, opciones);
}

setQuotaErrorHandler((mensaje) => {
  mostrarToast(mensaje, { duration: 6000 });
});

function estadoVencimiento(producto) {
  const fecha = normalizarFechaISO(producto && producto.fechaVencimiento);
  if (!fecha) return { dias: null, estado: null, fecha: "" };
  const [y, m, d] = fecha.split("-").map(Number);
  const hoy = new Date();
  const baseHoy = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  const objetivo = new Date(y, m - 1, d);
  const dias = Math.round((objetivo.getTime() - baseHoy.getTime()) / 86400000);
  if (dias < 0) return { dias, estado: "vencido", fecha };
  if (dias <= 15) return { dias, estado: "por_vencer", fecha };
  return { dias, estado: "ok", fecha };
}

function esPorVencer(producto) {
  const info = estadoVencimiento(producto);
  return info.estado === "vencido" || info.estado === "por_vencer";
}

function obtenerBadgeVencimientoHTML(producto) {
  const info = estadoVencimiento(producto);
  if (!info.estado || info.estado === "ok") return "";
  if (info.estado === "vencido") {
    const hace = Math.abs(info.dias);
    return `<span class="expiry-pill is-expired">Vencido${hace > 0 ? ` (${hace}d)` : ""}</span>`;
  }
  if (info.dias === 0) {
    return '<span class="expiry-pill is-expired">Vence hoy</span>';
  }
  return `<span class="expiry-pill is-soon">Vence en ${info.dias}d</span>`;
}

// --- Ajustes ---
function cargarAjustes() {
  try {
    const guardado = localStorage.getItem(SETTINGS_KEY);
    if (guardado) {
      const parsed = JSON.parse(guardado);
      return {
        nombreTienda: String(parsed.nombreTienda || DEFAULT_SETTINGS.nombreTienda).trim() || DEFAULT_SETTINGS.nombreTienda,
        moneda: String(parsed.moneda || DEFAULT_SETTINGS.moneda).trim() || DEFAULT_SETTINGS.moneda,
        margenAlerta:
          Number.isFinite(Number(parsed.margenAlerta)) && Number(parsed.margenAlerta) >= 0
            ? Number(parsed.margenAlerta)
            : DEFAULT_SETTINGS.margenAlerta,
        recargoHelada:
          parsed.recargoHelada !== undefined &&
          Number.isFinite(Number(parsed.recargoHelada)) &&
          Number(parsed.recargoHelada) >= 0
            ? Number(parsed.recargoHelada)
            : DEFAULT_SETTINGS.recargoHelada
      };
    }
  } catch (err) {}
  return { ...DEFAULT_SETTINGS };
}

function guardarAjustesStorage() {
  safeSetJSON(SETTINGS_KEY, ajustes);
}

function aplicarAjustesUI() {
  elHeaderStoreName.textContent = ajustes.nombreTienda;
  document.title = `${ajustes.nombreTienda} — Lista de Precios Offline`;
  document.querySelectorAll(".currency-symbol").forEach((el) => {
    el.textContent = ajustes.moneda;
  });
  document.querySelectorAll(".currency-opt").forEach((el) => {
    el.textContent = ajustes.moneda;
  });
  elResAlertaDesc.textContent = `Productos con margen menor al ${ajustes.margenAlerta}% o con pérdida.`;
  elAjusteNombre.value = ajustes.nombreTienda;
  elAjusteMoneda.value = ajustes.moneda;
  elAjusteMargen.value = String(ajustes.margenAlerta);
  if (elAjusteRecargoHelada) {
    elAjusteRecargoHelada.value = Number(ajustes.recargoHelada ?? DEFAULT_SETTINGS.recargoHelada).toFixed(2);
  }
  elAjusteConteoInfo.textContent = `${productos.length} ${productos.length === 1 ? "producto" : "productos"}`;
}

function guardarAjustesFormulario(event) {
  event.preventDefault();
  const nombre = elAjusteNombre.value.trim() || DEFAULT_SETTINGS.nombreTienda;
  const moneda = elAjusteMoneda.value || DEFAULT_SETTINGS.moneda;
  const margen = parseFloat(elAjusteMargen.value);
  const recargoHelada = elAjusteRecargoHelada ? parseFloat(elAjusteRecargoHelada.value) : DEFAULT_SETTINGS.recargoHelada;

  ajustes = {
    nombreTienda: nombre,
    moneda,
    margenAlerta: Number.isFinite(margen) && margen >= 0 ? margen : DEFAULT_SETTINGS.margenAlerta,
    recargoHelada:
      Number.isFinite(recargoHelada) && recargoHelada >= 0
        ? Number(recargoHelada.toFixed(2))
        : DEFAULT_SETTINGS.recargoHelada
  };

  guardarAjustesStorage();
  renderizarTodo();
  mostrarToast("Ajustes guardados");
}

// --- Productos ---
function limpiarCodigo(valor) {
  const txt = String(valor || "").trim();
  if (!txt || /^[-–—]+$/.test(txt) || /^(n\/a|na|s\/c|sc|ninguno|sin codigo)$/i.test(txt)) {
    return "";
  }
  return txt;
}

function normalizarProducto(item) {
  const precioVenta = Number(
    item.precioVenta !== undefined ? item.precioVenta : item.precio ?? 0
  );
  const precioCosto = Number(item.precioCosto !== undefined ? item.precioCosto : 0);
  const precioMayorRaw =
    item.precioMayor !== undefined && item.precioMayor !== null && item.precioMayor !== ""
      ? Number(item.precioMayor)
      : null;
  const cantidadMayorRaw = Number(item.cantidadMayor);
  const stockRaw =
    item.stock !== undefined && item.stock !== null && item.stock !== ""
      ? Number(item.stock)
      : null;
  const stockMinRaw = Number(item.stockMinimo);
  const recargoHeladaRaw =
    item.recargoHelada !== undefined && item.recargoHelada !== null && item.recargoHelada !== ""
      ? Number(item.recargoHelada)
      : null;

  return {
    id: item.id ? String(item.id) : generarId(),
    nombre: String(item.nombre || "").trim(),
    categoria: String(item.categoria || "General").trim() || "General",
    unidad: String(item.unidad || "Unidad").trim() || "Unidad",
    precioCosto: Number.isFinite(precioCosto) && precioCosto >= 0 ? precioCosto : 0,
    precioVenta: Number.isFinite(precioVenta) && precioVenta >= 0 ? precioVenta : 0,
    precioMayor:
      precioMayorRaw !== null && Number.isFinite(precioMayorRaw) && precioMayorRaw >= 0
        ? precioMayorRaw
        : null,
    cantidadMayor:
      Number.isFinite(cantidadMayorRaw) && cantidadMayorRaw >= 2 ? cantidadMayorRaw : 6,
    stock:
      stockRaw !== null && Number.isFinite(stockRaw) && stockRaw >= 0 ? stockRaw : null,
    stockMinimo:
      Number.isFinite(stockMinRaw) && stockMinRaw >= 0 ? stockMinRaw : 5,
    recargoHelada:
      recargoHeladaRaw !== null && Number.isFinite(recargoHeladaRaw) && recargoHeladaRaw >= 0
        ? Number(recargoHeladaRaw.toFixed(2))
        : null,
    fechaVencimiento: normalizarFechaISO(item.fechaVencimiento),
    proveedor: String(item.proveedor || "").trim(),
    fechaPrecio: String(item.fechaPrecio || "").trim(),
    codigo: limpiarCodigo(item.codigo),
    favorito: Boolean(item.favorito)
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
  } catch (err) {}
  return structuredClone(PRODUCTOS_EJEMPLO);
}

function guardarProductos() {
  safeSetJSON(STORAGE_KEY, productos);
}

// --- Multi-cuentas ---
function crearCuentaVacia(numero = 1) {
  return {
    id: generarId(),
    etiqueta: `Cuenta ${numero}`,
    cliente: "",
    items: [],
    descuentoTipo: "monto",
    descuentoValor: 0,
    metodoPago: "Efectivo",
    pagoCon: "",
    mixtoM1: "Yape",
    mixtoV1: "",
    mixtoM2: "Efectivo",
    mixtoV2: "",
    abonoInicial: "",
    abonoMetodo: "Efectivo",
    fechaCustom: "",
    horaCustom: ""
  };
}

function normalizarCuenta(c, idx = 0) {
  return {
    id: String(c.id || generarId()),
    etiqueta: String(c.etiqueta || `Cuenta ${idx + 1}`),
    cliente: String(c.cliente || ""),
    items: Array.isArray(c.items)
      ? c.items
          .map((it) => ({
            id: String(it.id || generarId()),
            productoId: it.productoId ? String(it.productoId) : null,
            nombre: String(it.nombre || "").trim(),
            unidad: String(it.unidad || "Unidad").trim(),
            precioCosto: Number(it.precioCosto) || 0,
            precioVenta: Number(it.precioVenta) || 0,
            precioMayor:
              it.precioMayor !== undefined && it.precioMayor !== null
                ? Number(it.precioMayor)
                : null,
            cantidadMayor: Number(it.cantidadMayor) >= 2 ? Number(it.cantidadMayor) : 6,
            cantidad: Number(it.cantidad) > 0 ? Number(it.cantidad) : 1,
            esBebida: Boolean(it.esBebida),
            esHelada: Boolean(it.esHelada),
            recargoHelada:
              it.recargoHelada !== undefined && it.recargoHelada !== null && Number(it.recargoHelada) >= 0
                ? Number(it.recargoHelada)
                : 0,
            unidadGranel: it.unidadGranel === "g" ? "g" : "kg"
          }))
          .filter((it) => it.nombre)
      : [],
    descuentoTipo: c.descuentoTipo === "pct" ? "pct" : "monto",
    descuentoValor: Number(c.descuentoValor) > 0 ? Number(c.descuentoValor) : 0,
    metodoPago: METODOS_TODOS.includes(c.metodoPago) ? c.metodoPago : "Efectivo",
    pagoCon: c.pagoCon !== undefined && c.pagoCon !== null ? String(c.pagoCon) : "",
    mixtoM1: METODOS_BASE.includes(c.mixtoM1) ? c.mixtoM1 : "Yape",
    mixtoV1: c.mixtoV1 !== undefined && c.mixtoV1 !== null ? String(c.mixtoV1) : "",
    mixtoM2: METODOS_BASE.includes(c.mixtoM2) ? c.mixtoM2 : "Efectivo",
    mixtoV2: c.mixtoV2 !== undefined && c.mixtoV2 !== null ? String(c.mixtoV2) : "",
    abonoInicial: c.abonoInicial !== undefined && c.abonoInicial !== null ? String(c.abonoInicial) : "",
    abonoMetodo: METODOS_BASE.includes(c.abonoMetodo) ? c.abonoMetodo : "Efectivo",
    fechaCustom: c.fechaCustom ? String(c.fechaCustom) : "",
    horaCustom: c.horaCustom ? String(c.horaCustom) : ""
  };
}

function cargarCuentas() {
  try {
    const guardado = localStorage.getItem(CUENTAS_KEY);
    if (guardado) {
      const parsed = JSON.parse(guardado);
      if (parsed && Array.isArray(parsed.lista) && parsed.lista.length > 0) {
        const lista = parsed.lista.map(normalizarCuenta);
        const activaId = lista.some((c) => c.id === parsed.activaId)
          ? parsed.activaId
          : lista[0].id;
        return { activaId, lista };
      }
    }
    // Migración desde cuenta única v1
    const v1 = localStorage.getItem(CUENTA_KEY);
    if (v1) {
      const p1 = JSON.parse(v1);
      const migrada = normalizarCuenta({ ...p1, etiqueta: "Cuenta 1" }, 0);
      return { activaId: migrada.id, lista: [migrada] };
    }
  } catch (err) {}
  const primera = crearCuentaVacia(1);
  return { activaId: primera.id, lista: [primera] };
}

function guardarCuentas() {
  safeSetJSON(CUENTAS_KEY, estadoCuentas);
}

function cuentaActiva() {
  return (
    estadoCuentas.lista.find((c) => c.id === estadoCuentas.activaId) ||
    estadoCuentas.lista[0]
  );
}

// --- Ventas ---
function cargarVentas() {
  try {
    const guardado = localStorage.getItem(VENTAS_KEY);
    if (guardado) {
      const parsed = JSON.parse(guardado);
      if (Array.isArray(parsed)) {
        return parsed.map((v) =>
          v && v.hora && /^\d{1,2}:\d{2}$/.test(String(v.hora).trim())
            ? { ...v, hora: formatearHora12h(v.hora) }
            : v
        );
      }
    }
  } catch (err) {}
  return [];
}

function guardarVentas() {
  safeSetJSON(VENTAS_KEY, ventas);
}

// --- Clientes registrados ---
function normalizarCliente(c) {
  const etiquetaVal = ["casero", "puntual", "contado"].includes(c.etiqueta) ? c.etiqueta : "";
  const topeNum =
    c.topeFiado !== undefined && c.topeFiado !== null && c.topeFiado !== ""
      ? Number(c.topeFiado)
      : null;
  return {
    id: c.id ? String(c.id) : generarId(),
    nombre: String(c.nombre || "").trim(),
    telefono: String(c.telefono || "").trim(),
    nota: String(c.nota || "").trim(),
    etiqueta: etiquetaVal,
    topeFiado: topeNum !== null && Number.isFinite(topeNum) && topeNum > 0 ? redondearMoneda(topeNum) : null
  };
}

function cargarClientes() {
  try {
    const guardado = localStorage.getItem(CLIENTES_KEY);
    if (guardado) {
      const parsed = JSON.parse(guardado);
      if (Array.isArray(parsed)) {
        return parsed.map(normalizarCliente).filter((c) => c.nombre);
      }
    }
  } catch (err) {}
  // Sembrar clientes desde ventas existentes con nombre propio
  const iniciales = [];
  const vistos = new Set();
  (ventas || []).forEach((v) => {
    const nombre = String(v.cliente || "").trim();
    if (!nombre || /^cliente$/i.test(nombre)) return;
    const clave = nombre.toLowerCase();
    if (!vistos.has(clave)) {
      vistos.add(clave);
      iniciales.push({
        id: generarId(),
        nombre,
        telefono: "",
        nota: "",
        etiqueta: "",
        topeFiado: null
      });
    }
  });
  return iniciales;
}

function guardarClientes() {
  safeSetJSON(CLIENTES_KEY, clientes);
}

function buscarClientePorNombre(nombre) {
  const clave = normalizarBusqueda(nombre);
  if (!clave) return null;
  return clientes.find((c) => normalizarBusqueda(c.nombre) === clave) || null;
}

function registrarClienteSiNoExiste(nombre) {
  const limpio = String(nombre || "").trim();
  if (!limpio || /^cliente$/i.test(limpio)) return;
  if (buscarClientePorNombre(limpio)) return;
  clientes.push({
    id: generarId(),
    nombre: limpio,
    telefono: "",
    nota: "",
    etiqueta: "",
    topeFiado: null
  });
  clientes.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  guardarClientes();
}

function esUnidadGranelKg(unidad) {
  const u = normalizarBusqueda(unidad);
  return u === "kg" || u === "kilo" || u === "kilos" || u === "granel";
}

function formatearPesoGranel(cantidadKg) {
  const kg = Number(cantidadKg) || 0;
  if (kg <= 0) return "0 g";
  const gramos = Math.round(kg * 1000);
  if (gramos < 1000) return `${gramos} g`;
  if (gramos % 1000 === 0) return `${gramos / 1000} Kg`;
  return `${formatearCantidad(kg)} Kg (${gramos} g)`;
}

function deudaFiadoCliente(nombreCliente) {
  const clave = normalizarBusqueda(nombreCliente);
  if (!clave) return { total: 0, cantidad: 0 };
  const pendientes = ventas.filter(
    (v) => esVentaFiadoPendiente(v) && normalizarBusqueda(v.cliente) === clave
  );
  return {
    total: redondearMoneda(pendientes.reduce((acc, v) => acc + saldoPendienteVenta(v), 0)),
    cantidad: pendientes.length
  };
}

function obtenerUrlWhatsApp(texto, nombreCliente = "") {
  const cli = nombreCliente ? buscarClientePorNombre(nombreCliente) : null;
  let digitos = cli && cli.telefono ? cli.telefono.replace(/\D/g, "") : "";
  if (digitos.length === 9 && digitos.startsWith("9")) {
    digitos = `51${digitos}`;
  }
  const base = digitos.length >= 10 ? `https://wa.me/${digitos}` : "https://wa.me/";
  return `${base}?text=${encodeURIComponent(texto)}`;
}

// --- Tema ---
function obtenerPreferenciaTema() {
  try {
    return localStorage.getItem(THEME_KEY) || "system";
  } catch (e) {
    return "system";
  }
}

function aplicarTema(preferencia) {
  const prefiereOscuro = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const esOscuro = preferencia === "dark" || (preferencia === "system" && prefiereOscuro);

  if (esOscuro) {
    document.documentElement.setAttribute("data-theme", "dark");
  } else {
    document.documentElement.removeAttribute("data-theme");
  }

  try {
    localStorage.setItem(THEME_KEY, preferencia);
  } catch (err) {}

  elIcoLuna.classList.toggle("hidden", esOscuro);
  elIcoSol.classList.toggle("hidden", !esOscuro);
  elBtnTema.title = esOscuro ? "Cambiar a modo día" : "Cambiar a modo noche";
  elBtnTema.setAttribute("aria-pressed", String(esOscuro));

  elThemeOpts.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.themeChoice === preferencia);
  });
}

function alternarTema() {
  const esOscuro = document.documentElement.getAttribute("data-theme") === "dark";
  aplicarTema(esOscuro ? "light" : "dark");
}

// --- Navegación ---
function cambiarVista(nombreVista) {
  if (!elViews[nombreVista]) return;
  vistaActual = nombreVista;

  Object.entries(elViews).forEach(([key, section]) => {
    section.classList.toggle("hidden", key !== nombreVista);
  });

  elNavBtns.forEach((btn) => {
    const esGearEnDatos = btn.id === "btn-header-ajustes" && nombreVista === "datos";
    btn.classList.toggle("active", btn.dataset.view === nombreVista || esGearEnDatos);
  });

  elFabNuevo.classList.toggle("hidden", nombreVista !== "catalogo");

  if (nombreVista === "resumen") {
    renderizarResumen();
  } else if (nombreVista === "lista") {
    renderizarListaCuenta();
  } else if (nombreVista === "clientes") {
    renderizarSeccionClientes();
  } else if (nombreVista === "ajustes") {
    aplicarAjustesUI();
  }
}

// --- Utilidades de precios y stock ---
function formatearPrecio(valor) {
  return `${ajustes.moneda} ${Number(valor || 0).toFixed(2)}`;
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

function esStockBajo(producto) {
  return producto.stock !== null && producto.stock <= producto.stockMinimo;
}

function obtenerBadgeStockHTML(producto) {
  if (producto.stock === null) {
    return '<span class="stock-none">—</span>';
  }
  if (producto.stock <= 0) {
    return '<span class="stock-pill stock-out">Agotado</span>';
  }
  if (producto.stock <= producto.stockMinimo) {
    return `<span class="stock-pill stock-low">Bajo: ${formatearCantidad(producto.stock)}</span>`;
  }
  return `<span class="stock-pill stock-ok">${formatearCantidad(producto.stock)}</span>`;
}

function esCategoriaBebida(categoria) {
  const cat = normalizarBusqueda(categoria);
  return /(bebida|gaseosa|cerveza|agua|jugo|refresco|licor|energizante)/.test(cat);
}

function obtenerRecargoHelada(producto) {
  if (!producto) return 0;
  if (producto.recargoHelada !== null && producto.recargoHelada !== undefined) {
    const val = Number(producto.recargoHelada);
    return Number.isFinite(val) && val >= 0 ? Number(val.toFixed(2)) : 0;
  }
  return esCategoriaBebida(producto.categoria)
    ? Number(ajustes.recargoHelada ?? DEFAULT_SETTINGS.recargoHelada)
    : 0;
}

function precioEfectivoItem(item) {
  const aplicaMayor =
    item.precioMayor !== null &&
    item.precioMayor >= 0 &&
    item.cantidad >= (item.cantidadMayor || 6);
  const base = aplicaMayor ? item.precioMayor : item.precioVenta;
  const recargoHelada = item.esHelada ? Math.max(0, Number(item.recargoHelada || 0)) : 0;
  return {
    precio: Number((base + recargoHelada).toFixed(2)),
    aplicaMayor,
    esHelada: Boolean(item.esHelada && recargoHelada > 0),
    recargoHelada
  };
}

function calcularTotalesDeCuenta(c) {
  let subtotalBruto = 0;
  let totalCosto = 0;
  let totalUnidades = 0;

  c.items.forEach((it) => {
    const { precio } = precioEfectivoItem(it);
    subtotalBruto += precio * it.cantidad;
    totalCosto += it.precioCosto * it.cantidad;
    totalUnidades += it.cantidad;
  });

  let descuentoMonto = 0;
  if (c.descuentoValor > 0) {
    descuentoMonto =
      c.descuentoTipo === "pct"
        ? subtotalBruto * (Math.min(c.descuentoValor, 100) / 100)
        : Math.min(c.descuentoValor, subtotalBruto);
  }

  const totalFinal = Math.max(0, subtotalBruto - descuentoMonto);
  return {
    subtotalBruto,
    descuentoMonto,
    totalVenta: totalFinal,
    totalGanancia: totalFinal - totalCosto,
    totalUnidades,
    cantidadLineas: c.items.length
  };
}

function obtenerCategoriasUnicas() {
  return [...new Set(productos.map((p) => p.categoria.trim()).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, "es")
  );
}

function actualizarBadgesCuenta() {
  const activa = cuentaActiva();
  const { totalVenta } = calcularTotalesDeCuenta(activa);
  const totalItemsAbiertos = estadoCuentas.lista.reduce((acc, c) => acc + c.items.length, 0);

  elStatCuentaTotal.textContent = formatearPrecio(totalVenta);

  [elBadgeDesktop, elBadgeMobile].forEach((badge) => {
    if (totalItemsAbiertos > 0) {
      badge.textContent = String(totalItemsAbiertos);
      badge.classList.remove("hidden");
    } else {
      badge.classList.add("hidden");
    }
  });
}

// --- Vista Catálogo ---
function renderizarChipsCategorias() {
  const categorias = obtenerCategoriasUnicas();
  const cantFavoritos = productos.filter((p) => p.favorito).length;
  const cantStockBajo = productos.filter(esStockBajo).length;
  const cantPorVencer = productos.filter(esPorVencer).length;

  if (
    filtroActual !== "todas" &&
    filtroActual !== "__favoritos__" &&
    filtroActual !== "__stock_bajo__" &&
    filtroActual !== "__por_vencer__" &&
    !categorias.includes(filtroActual)
  ) {
    filtroActual = "todas";
  }

  elChipsCategorias.innerHTML = "";

  const agregarChip = (valor, texto, extraClass = "") => {
    const btn = document.createElement("button");
    btn.type = "button";
    const activo = filtroActual === valor;
    btn.className = `chip ${extraClass} ${activo ? "active" : ""}`.trim();
    btn.textContent = texto;
    btn.setAttribute("aria-pressed", String(activo));
    if (activo && valor !== "todas") {
      btn.title = "Toca de nuevo para quitar este filtro";
    }
    btn.addEventListener("click", () => {
      if (valor !== "todas" && filtroActual === valor) {
        filtroActual = "todas";
      } else {
        filtroActual = valor;
      }
      renderizarCatalogo();
    });
    elChipsCategorias.appendChild(btn);
  };

  agregarChip("todas", `Todas (${productos.length})`);
  if (cantFavoritos > 0) {
    agregarChip("__favoritos__", `★ Favoritos (${cantFavoritos})`);
  }
  if (cantStockBajo > 0) {
    agregarChip("__stock_bajo__", `Stock bajo (${cantStockBajo})`, "chip-alert");
  }
  if (cantPorVencer > 0) {
    agregarChip("__por_vencer__", `Por vencer (${cantPorVencer})`, "chip-alert");
  }
  categorias.forEach((cat) => agregarChip(cat, cat));

  // Select lote y selects del modal producto
  elLoteCategoria.innerHTML = '<option value="todas">Todas las categorías</option>';
  categorias.forEach((cat) => {
    const opt2 = document.createElement("option");
    opt2.value = cat;
    opt2.textContent = cat;
    elLoteCategoria.appendChild(opt2);
  });
  poblarSelectsProducto();
}

const CATEGORIAS_BASE = [
  "Abarrotes",
  "Aseo personal",
  "Bebés",
  "Bebidas",
  "Carnes y pollos",
  "Condimentos",
  "Descartables",
  "Embutidos",
  "Frutas y verduras",
  "Helados",
  "Lácteos",
  "Librería",
  "Licores",
  "Limpieza",
  "Mascotas",
  "Panadería",
  "Snacks y golosinas",
  "Otros"
];

const ALIAS_CATEGORIAS = [
  { re: /^(frutas?|verduras?|frutas?\s+y\s+verduras?|hortalizas?|vegetales?)$/, cat: "Frutas y verduras" },
  { re: /^(carnes?|pollos?|aves?|pescados?|carniceria|carnes?\s+y\s+pollos?)$/, cat: "Carnes y pollos" },
  { re: /^(embutidos?|fiambres?|embutidos?\s+y\s+fiambres?)$/, cat: "Embutidos" },
  { re: /^(lacteos?|huevos?|lacteos?\s+y\s+huevos?)$/, cat: "Lácteos" },
  { re: /^(bebidas?|gaseosas?|aguas?|jugos?|refrescos?)$/, cat: "Bebidas" },
  { re: /^(licores?|cervezas?|trago|vinos?|licores?\s+y\s+cervezas?)$/, cat: "Licores" },
  { re: /^(abarrotes?|granel|menestras?|desayunos?|cereales?)$/, cat: "Abarrotes" },
  { re: /^(helados?|congelados?|helados?\s+y\s+congelados?)$/, cat: "Helados" },
  { re: /^(pan|panaderia|pasteleria|panaderia\s+y\s+pasteleria)$/, cat: "Panadería" },
  { re: /^(snacks?|golosinas?|galletas?|chocolates?|dulces?|snacks?\s+y\s+golosinas?)$/, cat: "Snacks y golosinas" },
  { re: /^(condimentos?|especias?|salsas?|sazonadores?)$/, cat: "Condimentos" },
  { re: /^(limpieza|hogar|detergentes?|limpieza\s+del\s+hogar)$/, cat: "Limpieza" },
  { re: /^(aseo|higiene|personal|aseo\s+personal)$/, cat: "Aseo personal" },
  { re: /^(bebes?|panales?)$/, cat: "Bebés" },
  { re: /^(mascotas?|perros?|gatos?)$/, cat: "Mascotas" },
  { re: /^(libreria|utiles?|escolares?)$/, cat: "Librería" },
  { re: /^(descartables?|envases?|bolsas?)$/, cat: "Descartables" },
  { re: /^(otros?|general|varios?|bazar|ferreteria|farmacia)$/, cat: "Otros" }
];

function resolverAliasCategoria(texto) {
  const norm = normalizarBusqueda(texto);
  if (!norm) return null;
  const exacta = CATEGORIAS_BASE.find((c) => normalizarBusqueda(c) === norm);
  if (exacta) return exacta;
  const hit = ALIAS_CATEGORIAS.find((a) => a.re.test(norm));
  return hit ? hit.cat : null;
}

function abrirModalCategorias() {
  if (!elModalCategorias || !elCategoriasEditorLista) return;
  if (elDatalistCategoriasBase) {
    elDatalistCategoriasBase.innerHTML = "";
    CATEGORIAS_BASE.forEach((cat) => {
      const opt = document.createElement("option");
      opt.value = cat;
      elDatalistCategoriasBase.appendChild(opt);
    });
  }
  renderizarEditorCategorias();
  if (!elModalCategorias.open) elModalCategorias.showModal();
}

function renderizarEditorCategorias() {
  if (!elCategoriasEditorLista) return;
  const conteos = new Map();
  productos.forEach((p) => {
    const cat = String(p.categoria || "Otros").trim() || "Otros";
    conteos.set(cat, (conteos.get(cat) || 0) + 1);
  });

  const lista = [...conteos.entries()].sort((a, b) => a[0].localeCompare(b[0], "es"));
  elCategoriasEditorLista.innerHTML = "";

  if (lista.length === 0) {
    elCategoriasEditorLista.innerHTML =
      '<p class="help-text">Aún no tienes productos con categorías para editar.</p>';
    return;
  }

  lista.forEach(([catActual, cant]) => {
    const row = document.createElement("div");
    row.className = "cat-editor-row";

    const meta = document.createElement("div");
    meta.className = "cat-editor-meta";
    const strong = document.createElement("strong");
    strong.textContent = catActual;
    const countSpan = document.createElement("span");
    countSpan.textContent = `${cant} ${cant === 1 ? "producto" : "productos"}`;
    meta.append(strong, countSpan);

    const controls = document.createElement("div");
    controls.className = "cat-editor-controls";

    const input = document.createElement("input");
    input.type = "text";
    input.setAttribute("list", "datalist-categorias-base");
    input.value = catActual;
    input.placeholder = "Nuevo nombre (ej. Frutas y verduras)";

    const btnGuardar = document.createElement("button");
    btnGuardar.type = "button";
    btnGuardar.className = "btn btn-sm btn-primary";
    btnGuardar.textContent = "Cambiar";

    const ejecutarRenombre = () => {
      const nuevoNombre = input.value.trim();
      if (!nuevoNombre) {
        mostrarToast("Escribe un nombre válido para la categoría");
        input.focus();
        return;
      }
      if (nuevoNombre === catActual) {
        mostrarToast("Escribe o elige un nombre diferente");
        return;
      }
      renombrarCategoria(catActual, nuevoNombre);
    };

    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        ejecutarRenombre();
      }
    });
    btnGuardar.addEventListener("click", ejecutarRenombre);

    controls.append(input, btnGuardar);
    row.append(meta, controls);
    elCategoriasEditorLista.appendChild(row);
  });
}

function renombrarCategoria(catOrigen, catDestino) {
  const destinoLimpio = String(catDestino || "").trim();
  if (!destinoLimpio || catOrigen === destinoLimpio) return;

  let actualizados = 0;
  productos.forEach((p) => {
    const actual = String(p.categoria || "Otros").trim() || "Otros";
    if (actual === catOrigen) {
      p.categoria = destinoLimpio;
      actualizados++;
    }
  });

  if (filtroActual === catOrigen) {
    filtroActual = destinoLimpio;
  }

  guardarProductos();
  renderizarTodo();
  renderizarEditorCategorias();
  mostrarToast(
    `${actualizados} ${actualizados === 1 ? "producto pasado" : "productos pasados"} a "${destinoLimpio}"`
  );
}

const UNIDADES_BASE = [
  "Unidad",
  "Botella",
  "Kg",
  "Lata",
  "Bolsa",
  "Caja",
  "Paquete",
  "Litro",
  "Sixpack",
  "Docena"
];

function poblarSelectsProducto(categoriaSeleccionadaVal, unidadSeleccionadaVal) {
  const cats = [
    ...new Set([...CATEGORIAS_BASE, ...obtenerCategoriasUnicas()])
  ].sort((a, b) => a.localeCompare(b, "es"));

  const prevCat = categoriaSeleccionadaVal !== undefined ? categoriaSeleccionadaVal : elInputCategoria.value;
  elInputCategoria.innerHTML = "";
  cats.forEach((cat) => {
    const opt = document.createElement("option");
    opt.value = cat;
    opt.textContent = cat;
    elInputCategoria.appendChild(opt);
  });
  const optNuevaCat = document.createElement("option");
  optNuevaCat.value = "__nueva__";
  optNuevaCat.textContent = "+ Nueva categoría...";
  elInputCategoria.appendChild(optNuevaCat);

  if (prevCat && cats.includes(prevCat)) {
    elInputCategoria.value = prevCat;
  } else if (prevCat === "__nueva__") {
    elInputCategoria.value = "__nueva__";
  } else {
    elInputCategoria.value = cats.includes("Abarrotes") ? "Abarrotes" : cats[0];
  }

  const unidadesCatalogo = productos.map((p) => p.unidad.trim()).filter(Boolean);
  const unidades = [...new Set([...UNIDADES_BASE, ...unidadesCatalogo])];
  const prevUni = unidadSeleccionadaVal !== undefined ? unidadSeleccionadaVal : elInputUnidad.value;
  elInputUnidad.innerHTML = "";
  unidades.forEach((uni) => {
    const opt = document.createElement("option");
    opt.value = uni;
    opt.textContent = uni;
    elInputUnidad.appendChild(opt);
  });
  const optNuevaUni = document.createElement("option");
  optNuevaUni.value = "__nueva__";
  optNuevaUni.textContent = "+ Otra unidad...";
  elInputUnidad.appendChild(optNuevaUni);

  if (prevUni && unidades.includes(prevUni)) {
    elInputUnidad.value = prevUni;
  } else if (prevUni === "__nueva__") {
    elInputUnidad.value = "__nueva__";
  } else {
    elInputUnidad.value = "Unidad";
  }

  sincronizarInputsPersonalizados();
}

function sincronizarInputsPersonalizados() {
  const esNuevaCat = elInputCategoria.value === "__nueva__";
  elInputCategoriaNueva.classList.toggle("hidden", !esNuevaCat);
  elInputCategoriaNueva.required = esNuevaCat;

  const esNuevaUni = elInputUnidad.value === "__nueva__";
  elInputUnidadNueva.classList.toggle("hidden", !esNuevaUni);
  elInputUnidadNueva.required = esNuevaUni;
}

function estaADistanciaUno(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let diffs = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
    } else {
      diffs++;
      if (diffs > 1) return false;
      if (a.length > b.length) i++;
      else if (b.length > a.length) j++;
      else {
        i++;
        j++;
      }
    }
  }
  return diffs + (a.length - i) + (b.length - j) <= 1;
}

function coincideBusquedaProducto(p, consultaRaw) {
  const consulta = normalizarBusqueda(consultaRaw);
  if (!consulta) return true;

  const tokens = consulta.split(" ").filter(Boolean);
  if (tokens.length === 0) return true;

  const textoNorm = normalizarBusqueda(
    `${p.nombre} ${p.categoria} ${p.unidad} ${p.proveedor || ""} ${p.codigo || ""}`
  );
  const textoCompacto = textoNorm.replace(/\s+/g, "");
  const palabras = textoNorm.split(" ").filter(Boolean);

  return tokens.every((token) => {
    if (textoNorm.includes(token) || textoCompacto.includes(token)) return true;
    // Tolerancia a 1 error de tipeo en palabras de 4+ letras (no en medidas numéricas)
    if (token.length >= 4 && !/^\d/.test(token)) {
      return palabras.some((w) => w.length >= 4 && estaADistanciaUno(token, w));
    }
    return false;
  });
}

function obtenerProductosFiltrados() {
  const texto = elBusqueda.value.trim();
  const orden = elOrdenar.value;

  const filtrados = productos.filter((p) => {
    const coincideTexto = coincideBusquedaProducto(p, texto);

    let coincideFiltro = true;
    if (filtroActual === "__favoritos__") coincideFiltro = p.favorito;
    else if (filtroActual === "__stock_bajo__") coincideFiltro = esStockBajo(p);
    else if (filtroActual === "__por_vencer__") coincideFiltro = esPorVencer(p);
    else if (filtroActual !== "todas") coincideFiltro = p.categoria === filtroActual;

    return coincideTexto && coincideFiltro;
  });

  filtrados.sort((a, b) => {
    switch (orden) {
      case "favoritos":
        if (a.favorito !== b.favorito) return a.favorito ? -1 : 1;
        return a.nombre.localeCompare(b.nombre, "es");
      case "nombre-desc":
        return b.nombre.localeCompare(a.nombre, "es");
      case "venta-asc":
        return a.precioVenta - b.precioVenta;
      case "venta-desc":
        return b.precioVenta - a.precioVenta;
      case "costo-asc":
        return a.precioCosto - b.precioCosto;
      case "ganancia-desc":
        return (b.precioVenta - b.precioCosto) - (a.precioVenta - a.precioCosto);
      case "nombre-asc":
      default:
        return a.nombre.localeCompare(b.nombre, "es");
    }
  });

  return filtrados;
}

function cantidadEnCuentaActiva(productoId) {
  const encontrada = cuentaActiva().items.find((it) => it.productoId === productoId);
  return encontrada ? encontrada.cantidad : 0;
}

function toggleFavorito(productoId) {
  productos = productos.map((p) =>
    p.id === productoId ? { ...p, favorito: !p.favorito } : p
  );
  guardarProductos();
  renderizarTodo();
}

function actualizarBarraSeleccion() {
  // Limpiar IDs que ya no existan
  const idsExistentes = new Set(productos.map((p) => p.id));
  for (const id of [...seleccionados]) {
    if (!idsExistentes.has(id)) seleccionados.delete(id);
  }

  elBulkBar.classList.toggle("hidden", !modoSeleccion);
  if (elBtnModoSeleccion) {
    elBtnModoSeleccion.classList.toggle("btn-primary", modoSeleccion);
    elBtnModoSeleccion.classList.toggle("btn-secondary", !modoSeleccion);
  }

  const n = seleccionados.size;
  elBulkCount.textContent = `${n} ${n === 1 ? "seleccionado" : "seleccionados"}`;
  elBulkDelLabel.textContent = `Eliminar (${n})`;
  elBtnBulkEliminar.disabled = n === 0;
}

function alternarModoSeleccion(forzarEstado) {
  modoSeleccion = typeof forzarEstado === "boolean" ? forzarEstado : !modoSeleccion;
  if (!modoSeleccion) {
    seleccionados.clear();
  }
  renderizarCatalogo();
}

function toggleSeleccionProducto(id) {
  if (seleccionados.has(id)) {
    seleccionados.delete(id);
  } else {
    seleccionados.add(id);
  }
  renderizarCatalogo();
}

function seleccionarTodosVisibles() {
  const filtrados = obtenerProductosFiltrados();
  filtrados.forEach((p) => seleccionados.add(p.id));
  renderizarCatalogo();
}

function limpiarSeleccion() {
  seleccionados.clear();
  renderizarCatalogo();
}

function eliminarSeleccionados() {
  const cantidad = seleccionados.size;
  if (cantidad === 0) return;
  if (!confirm(`¿Eliminar los ${cantidad} producto(s) seleccionados? Esta acción no se puede deshacer.`)) {
    return;
  }
  productos = productos.filter((p) => !seleccionados.has(p.id));
  seleccionados.clear();
  modoSeleccion = false;
  guardarProductos();
  renderizarTodo();
  mostrarToast(`Se eliminaron ${cantidad} producto(s)`);
}

let ignorarProximoClickHasta = 0;

function adjuntarPulsacionLarga(elemento, productoId) {
  let timer = null;
  let inicioX = 0;
  let inicioY = 0;

  const cancelar = () => {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
  };

  elemento.addEventListener("pointerdown", (e) => {
    if (modoSeleccion) return;
    if (e.button && e.button !== 0) return;
    if (e.target.closest("button, input, a, select")) return;

    inicioX = e.clientX;
    inicioY = e.clientY;
    cancelar();

    timer = setTimeout(() => {
      timer = null;
      modoSeleccion = true;
      seleccionados.add(productoId);
      ignorarProximoClickHasta = Date.now() + 400;
      if (navigator.vibrate) {
        try {
          navigator.vibrate(25);
        } catch (err) {}
      }
      renderizarCatalogo();
    }, 450);
  });

  elemento.addEventListener("pointermove", (e) => {
    if (!timer) return;
    const dx = Math.abs(e.clientX - inicioX);
    const dy = Math.abs(e.clientY - inicioY);
    if (dx > 10 || dy > 10) cancelar();
  });

  elemento.addEventListener("pointerup", cancelar);
  elemento.addEventListener("pointercancel", cancelar);
  elemento.addEventListener("pointerleave", cancelar);
  elemento.addEventListener("contextmenu", (e) => {
    if (timer || Date.now() < ignorarProximoClickHasta) {
      e.preventDefault();
    }
  });
}

function renderizarCatalogo() {
  renderizarChipsCategorias();
  actualizarBarraSeleccion();
  const filtrados = obtenerProductosFiltrados();

  elListaTabla.innerHTML = "";
  elListaCards.innerHTML = "";

  if (filtrados.length === 0) {
    elSinResultados.classList.remove("hidden");
  } else {
    elSinResultados.classList.add("hidden");

    filtrados.forEach((producto) => {
      const infoGanancia = formatearGanancia(producto);
      const estaSeleccionado = modoSeleccion && seleccionados.has(producto.id);
      const cantEnCuenta = cantidadEnCuentaActiva(producto.id);
      const etiquetaLista =
        cantEnCuenta > 0 ? `Lista (${formatearCantidad(cantEnCuenta)})` : "Lista";
      const mayorHtml =
        producto.precioMayor !== null
          ? `<span class="wholesale-pill">Mayor ≥${producto.cantidadMayor}: ${formatearPrecio(producto.precioMayor)}</span>`
          : "";

      // Fila escritorio
      const tr = document.createElement("tr");
      adjuntarPulsacionLarga(tr, producto.id);
      if (modoSeleccion) {
        tr.classList.add("selectable-row");
        if (estaSeleccionado) tr.classList.add("is-selected");
        tr.addEventListener("click", (e) => {
          if (Date.now() < ignorarProximoClickHasta) return;
          if (e.target.closest("button, input")) return;
          toggleSeleccionProducto(producto.id);
        });
      }

      const tdNombre = document.createElement("td");
      const prodCell = document.createElement("div");
      prodCell.className = "prod-cell";

      if (modoSeleccion) {
        const chk = document.createElement("input");
        chk.type = "checkbox";
        chk.className = "select-checkbox";
        chk.checked = estaSeleccionado;
        chk.setAttribute("aria-label", `Seleccionar ${producto.nombre}`);
        chk.addEventListener("change", () => toggleSeleccionProducto(producto.id));
        prodCell.appendChild(chk);
      } else {
        const btnStar = document.createElement("button");
        btnStar.type = "button";
        btnStar.className = `btn-star ${producto.favorito ? "active" : ""}`;
        btnStar.innerHTML = SVG_STAR;
        btnStar.title = producto.favorito ? "Quitar de favoritos" : "Marcar favorito";
        btnStar.addEventListener("click", () => toggleFavorito(producto.id));
        prodCell.appendChild(btnStar);
      }

      const prodInfo = document.createElement("div");
      const prodName = document.createElement("div");
      prodName.className = "prod-name";
      prodName.textContent = producto.nombre;
      const expiryHtml = obtenerBadgeVencimientoHTML(producto);
      const prodSub = document.createElement("div");
      prodSub.className = "prod-sub";
      prodSub.innerHTML = `<span>${producto.unidad}</span>${mayorHtml}${expiryHtml}${
        producto.proveedor ? `<span>· ${producto.proveedor}</span>` : ""
      }${producto.codigo ? `<span>· ${producto.codigo}</span>` : ""}`;
      prodInfo.append(prodName, prodSub);
      prodCell.appendChild(prodInfo);
      tdNombre.appendChild(prodCell);

      const tdCategoria = document.createElement("td");
      const badge = document.createElement("span");
      badge.className = "badge";
      badge.textContent = producto.categoria;
      tdCategoria.appendChild(badge);

      const tdStock = document.createElement("td");
      tdStock.innerHTML = obtenerBadgeStockHTML(producto);

      const tdCosto = document.createElement("td");
      tdCosto.className = "text-right cost-cell";
      tdCosto.textContent = formatearPrecio(producto.precioCosto);

      const tdVenta = document.createElement("td");
      tdVenta.className = "text-right price-cell";
      const recargoHelada = obtenerRecargoHelada(producto);
      const btnPrecioRapido = document.createElement("button");
      btnPrecioRapido.type = "button";
      btnPrecioRapido.className = "price-quick-btn";
      btnPrecioRapido.textContent = formatearPrecio(producto.precioVenta);
      btnPrecioRapido.title = "Toca para editar precio o stock rápido";
      btnPrecioRapido.addEventListener("click", () => abrirModalRapido(producto));
      tdVenta.appendChild(btnPrecioRapido);
      if (recargoHelada > 0) {
        const coldDesk = document.createElement("div");
        coldDesk.className = "cold-price-hint";
        coldDesk.style.justifyContent = "flex-end";
        coldDesk.innerHTML = `${SVG_SNOWFLAKE}<span>Helada ${formatearPrecio(
          producto.precioVenta + recargoHelada
        )}</span>`;
        tdVenta.appendChild(coldDesk);
      }
      if (esUnidadGranelKg(producto.unidad) && Number(producto.precioVenta) > 0) {
        const fracDesk = document.createElement("div");
        fracDesk.className = "granel-frac-hint";
        fracDesk.textContent = `¼: ${formatearPrecio(producto.precioVenta * 0.25)} · ½: ${formatearPrecio(
          producto.precioVenta * 0.5
        )}`;
        tdVenta.appendChild(fracDesk);
      }

      const tdGanancia = document.createElement("td");
      tdGanancia.className = `text-right profit-cell ${infoGanancia.clase}`;
      tdGanancia.textContent = infoGanancia.texto;

      const tdAcciones = document.createElement("td");
      tdAcciones.className = "text-center";
      const wrapAcc = document.createElement("div");
      wrapAcc.className = "actions-inline";

      const btnAgregarLista = document.createElement("button");
      btnAgregarLista.type = "button";
      btnAgregarLista.className = "btn-icon add-lista";
      btnAgregarLista.innerHTML = `${SVG_PLUS}<span>${etiquetaLista}</span>`;
      btnAgregarLista.title = "Agregar a la cuentita";
      btnAgregarLista.addEventListener("click", () => agregarProductoACuenta(producto));

      const btnEditar = document.createElement("button");
      btnEditar.type = "button";
      btnEditar.className = "btn-icon";
      btnEditar.innerHTML = SVG_EDIT;
      btnEditar.title = "Editar";
      btnEditar.addEventListener("click", () => abrirModalEditar(producto));

      const btnEliminar = document.createElement("button");
      btnEliminar.type = "button";
      btnEliminar.className = "btn-icon delete";
      btnEliminar.innerHTML = SVG_TRASH;
      btnEliminar.title = "Eliminar";
      btnEliminar.addEventListener("click", () => eliminarProducto(producto.id, producto.nombre));

      wrapAcc.append(btnAgregarLista, btnEditar, btnEliminar);
      tdAcciones.appendChild(wrapAcc);

      tr.append(tdNombre, tdCategoria, tdStock, tdCosto, tdVenta, tdGanancia, tdAcciones);
      elListaTabla.appendChild(tr);

      // Tarjeta móvil
      const card = document.createElement("article");
      card.className = "product-card";
      adjuntarPulsacionLarga(card, producto.id);
      if (modoSeleccion) {
        card.classList.add("selectable-row");
        if (estaSeleccionado) card.classList.add("is-selected");
        card.addEventListener("click", (e) => {
          if (Date.now() < ignorarProximoClickHasta) return;
          if (e.target.closest("button, input")) return;
          toggleSeleccionProducto(producto.id);
        });
      }

      const top = document.createElement("div");
      top.className = "product-card-top";

      const titleWrap = document.createElement("div");
      titleWrap.className = "product-card-title-wrap";

      if (modoSeleccion) {
        const chkMob = document.createElement("input");
        chkMob.type = "checkbox";
        chkMob.className = "select-checkbox";
        chkMob.checked = estaSeleccionado;
        chkMob.setAttribute("aria-label", `Seleccionar ${producto.nombre}`);
        chkMob.addEventListener("change", () => toggleSeleccionProducto(producto.id));
        titleWrap.appendChild(chkMob);
      } else {
        const btnStarMob = document.createElement("button");
        btnStarMob.type = "button";
        btnStarMob.className = `btn-star ${producto.favorito ? "active" : ""}`;
        btnStarMob.innerHTML = SVG_STAR;
        btnStarMob.addEventListener("click", () => toggleFavorito(producto.id));
        titleWrap.appendChild(btnStarMob);
      }

      const info = document.createElement("div");
      const title = document.createElement("div");
      title.className = "product-card-title";
      title.textContent = producto.nombre;

      const meta = document.createElement("div");
      meta.className = "product-card-meta";
      meta.innerHTML = `<span class="badge">${producto.categoria}</span><span>· ${producto.unidad}</span>${mayorHtml}${expiryHtml}`;
      info.append(title, meta);
      titleWrap.appendChild(info);

      const stockWrap = document.createElement("div");
      if (producto.stock !== null) {
        stockWrap.innerHTML = obtenerBadgeStockHTML(producto);
      }

      top.append(titleWrap, stockWrap);

      const prices = document.createElement("div");
      prices.className = "product-card-prices";

      const colCosto = document.createElement("div");
      colCosto.className = "price-col";
      colCosto.innerHTML = `<span>Costo</span><strong class="cost-cell">${formatearPrecio(producto.precioCosto)}</strong>`;

      const colVenta = document.createElement("div");
      colVenta.className = "price-col";
      colVenta.innerHTML = "<span>Venta</span>";
      const btnPrecioMob = document.createElement("button");
      btnPrecioMob.type = "button";
      btnPrecioMob.className = "price-quick-btn";
      btnPrecioMob.style.textAlign = "left";
      btnPrecioMob.textContent = formatearPrecio(producto.precioVenta);
      btnPrecioMob.addEventListener("click", () => abrirModalRapido(producto));
      colVenta.appendChild(btnPrecioMob);
      if (recargoHelada > 0) {
        const coldMob = document.createElement("div");
        coldMob.className = "cold-price-hint";
        coldMob.innerHTML = `${SVG_SNOWFLAKE}<span>Helada ${formatearPrecio(
          producto.precioVenta + recargoHelada
        )}</span>`;
        colVenta.appendChild(coldMob);
      }
      if (esUnidadGranelKg(producto.unidad) && Number(producto.precioVenta) > 0) {
        const fracMob = document.createElement("div");
        fracMob.className = "granel-frac-hint";
        fracMob.textContent = `¼: ${formatearPrecio(producto.precioVenta * 0.25)} · ½: ${formatearPrecio(
          producto.precioVenta * 0.5
        )}`;
        colVenta.appendChild(fracMob);
      }

      const colGan = document.createElement("div");
      colGan.className = "price-col";
      colGan.innerHTML = `<span>Ganancia</span><strong class="${infoGanancia.clase}">${infoGanancia.texto}</strong>`;

      prices.append(colCosto, colVenta, colGan);

      const actions = document.createElement("div");
      actions.className = "product-card-actions";

      const btnAddMob = document.createElement("button");
      btnAddMob.type = "button";
      btnAddMob.className = "btn-icon add-lista";
      btnAddMob.innerHTML = `${SVG_PLUS}<span>${etiquetaLista}</span>`;
      btnAddMob.addEventListener("click", () => agregarProductoACuenta(producto));

      const rightMob = document.createElement("div");
      rightMob.className = "product-card-actions-right";

      const btnWaMob = document.createElement("button");
      btnWaMob.type = "button";
      btnWaMob.className = "btn-icon";
      btnWaMob.innerHTML = SVG_MSG;
      btnWaMob.title = "Compartir por WhatsApp";
      btnWaMob.addEventListener("click", () => compartirProductoWhatsApp(producto));

      const btnEditMob = document.createElement("button");
      btnEditMob.type = "button";
      btnEditMob.className = "btn-icon";
      btnEditMob.innerHTML = SVG_EDIT;
      btnEditMob.title = "Editar";
      btnEditMob.addEventListener("click", () => abrirModalEditar(producto));

      const btnDelMob = document.createElement("button");
      btnDelMob.type = "button";
      btnDelMob.className = "btn-icon delete";
      btnDelMob.innerHTML = SVG_TRASH;
      btnDelMob.title = "Eliminar";
      btnDelMob.addEventListener("click", () => eliminarProducto(producto.id, producto.nombre));

      rightMob.append(btnWaMob, btnEditMob, btnDelMob);
      actions.append(btnAddMob, rightMob);
      card.append(top, prices);
      if (!modoSeleccion) {
        card.appendChild(actions);
      }
      elListaCards.appendChild(card);
    });
  }

  const totalStockBajo = productos.filter(esStockBajo).length;
  elStatTotal.textContent = String(filtrados.length);
  elStatStockBajo.textContent = String(totalStockBajo);
  elStatStockBajo.className = totalStockBajo > 0 ? "profit-negative" : "";
  actualizarBadgesCuenta();
}

// --- Vista Lista / Cuentita (multi-cuentas) ---
function renderizarTabsCuentas() {
  elCuentasTabs.innerHTML = "";
  estadoCuentas.lista.forEach((c, idx) => {
    const activa = c.id === estadoCuentas.activaId;
    const { totalVenta } = calcularTotalesDeCuenta(c);
    const nombreTab = c.cliente.trim() || c.etiqueta || `Cuenta ${idx + 1}`;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `account-tab ${activa ? "active" : ""}`;
    btn.addEventListener("click", () => {
      estadoCuentas.activaId = c.id;
      guardarCuentas();
      renderizarListaCuenta();
      renderizarCatalogo();
    });

    const txt = document.createElement("span");
    txt.textContent =
      c.items.length > 0 ? `${nombreTab} (${formatearPrecio(totalVenta)})` : nombreTab;
    btn.appendChild(txt);

    if (estadoCuentas.lista.length > 1) {
      const closeBtn = document.createElement("span");
      closeBtn.className = "account-tab-close";
      closeBtn.textContent = "×";
      closeBtn.title = "Cerrar esta cuenta";
      closeBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        cerrarCuentaTab(c.id);
      });
      btn.appendChild(closeBtn);
    }

    elCuentasTabs.appendChild(btn);
  });
}

function agregarNuevaCuentaTab() {
  if (estadoCuentas.lista.length >= 6) {
    mostrarToast("Máximo 6 cuentas abiertas a la vez");
    return;
  }
  const nueva = crearCuentaVacia(estadoCuentas.lista.length + 1);
  estadoCuentas.lista.push(nueva);
  estadoCuentas.activaId = nueva.id;
  guardarCuentas();
  renderizarListaCuenta();
  renderizarCatalogo();
  mostrarToast(`Nueva ${nueva.etiqueta} abierta`);
}

function cerrarCuentaTab(cuentaId) {
  if (estadoCuentas.lista.length <= 1) return;
  const target = estadoCuentas.lista.find((c) => c.id === cuentaId);
  if (target && target.items.length > 0) {
    if (!confirm("Esta cuenta tiene productos. ¿Cerrar y descartarla?")) return;
  }
  estadoCuentas.lista = estadoCuentas.lista.filter((c) => c.id !== cuentaId);
  if (estadoCuentas.activaId === cuentaId) {
    estadoCuentas.activaId = estadoCuentas.lista[0].id;
  }
  guardarCuentas();
  renderizarListaCuenta();
  renderizarCatalogo();
}

function agregarProductoACuenta(producto) {
  const c = cuentaActiva();
  const recargo = obtenerRecargoHelada(producto);
  const esBebida = esCategoriaBebida(producto.categoria) || recargo > 0;
  const existente = c.items.find((it) => it.productoId === producto.id);
  if (existente) {
    existente.cantidad = Number((existente.cantidad + 1).toFixed(3));
    existente.precioVenta = producto.precioVenta;
    existente.precioCosto = producto.precioCosto;
    existente.precioMayor = producto.precioMayor;
    existente.cantidadMayor = producto.cantidadMayor;
    existente.esBebida = esBebida;
    if (!existente.esHelada || existente.recargoHelada === 0) {
      existente.recargoHelada = recargo;
    }
  } else {
    c.items.push({
      id: generarId(),
      productoId: producto.id,
      nombre: producto.nombre,
      unidad: producto.unidad,
      precioCosto: producto.precioCosto,
      precioVenta: producto.precioVenta,
      precioMayor: producto.precioMayor,
      cantidadMayor: producto.cantidadMayor,
      cantidad: 1,
      esBebida,
      esHelada: false,
      recargoHelada: recargo
    });
  }

  guardarCuentas();
  renderizarCatalogo();
  if (vistaActual === "lista") {
    renderizarListaCuenta();
  }
  mostrarToast(`+1 ${producto.nombre} en ${c.cliente.trim() || c.etiqueta}`);
}

function toggleHeladaItem(itemId) {
  const c = cuentaActiva();
  c.items = c.items.map((it) => {
    if (it.id !== itemId) return it;
    const prodRef = it.productoId ? productos.find((p) => p.id === it.productoId) : null;
    const recargoBase =
      it.recargoHelada > 0
        ? it.recargoHelada
        : obtenerRecargoHelada(prodRef) || Number(ajustes.recargoHelada ?? DEFAULT_SETTINGS.recargoHelada) || 0.2;
    return {
      ...it,
      esHelada: !it.esHelada,
      recargoHelada: recargoBase
    };
  });
  guardarCuentas();
  renderizarListaCuenta();
  renderizarCatalogo();
}

function cambiarRecargoHeladaItem(itemId, nuevoRecargo) {
  const valor = Number(nuevoRecargo);
  if (!Number.isFinite(valor) || valor < 0) return;
  const c = cuentaActiva();
  c.items = c.items.map((it) =>
    it.id === itemId
      ? {
          ...it,
          esHelada: valor > 0,
          recargoHelada: Number(valor.toFixed(2))
        }
      : it
  );
  guardarCuentas();
  renderizarListaCuenta();
  renderizarCatalogo();
}

function agregarItemManualACuenta(event) {
  event.preventDefault();
  const nombre = elManualNombre.value.trim();
  const cantidad = parseFloat(elManualCantidad.value);
  const precioVenta = parseFloat(elManualPrecio.value);

  if (!nombre || Number.isNaN(cantidad) || cantidad <= 0 || Number.isNaN(precioVenta) || precioVenta < 0) {
    return;
  }

  const c = cuentaActiva();
  c.items.push({
    id: generarId(),
    productoId: null,
    nombre,
    unidad: "Unidad",
    precioCosto: 0,
    precioVenta,
    precioMayor: null,
    cantidadMayor: 6,
    cantidad,
    esBebida: false,
    esHelada: false,
    recargoHelada: 0
  });

  guardarCuentas();
  elFormItemManual.reset();
  elManualCantidad.value = "1";
  renderizarListaCuenta();
  actualizarBadgesCuenta();
  mostrarToast(`Agregado: ${nombre}`);
}

function actualizarCantidadItem(itemId, nuevaCantidad) {
  const cant = Number(nuevaCantidad);
  if (Number.isNaN(cant) || cant <= 0) {
    eliminarItemDeCuenta(itemId);
    return;
  }
  const c = cuentaActiva();
  c.items = c.items.map((it) =>
    it.id === itemId ? { ...it, cantidad: Number(cant.toFixed(3)) } : it
  );
  guardarCuentas();
  renderizarListaCuenta();
  renderizarCatalogo();
}

function eliminarItemDeCuenta(itemId) {
  const c = cuentaActiva();
  const idx = c.items.findIndex((it) => it.id === itemId);
  if (idx === -1) return;
  const eliminado = structuredClone(c.items[idx]);
  const cuentaId = c.id;
  c.items.splice(idx, 1);
  guardarCuentas();
  renderizarListaCuenta();
  renderizarCatalogo();
  mostrarToast(`"${eliminado.nombre}" quitado`, {
    actionLabel: "Deshacer",
    onAction: () => {
      const target = estadoCuentas.lista.find((x) => x.id === cuentaId);
      if (!target) return;
      target.items.splice(Math.min(idx, target.items.length), 0, eliminado);
      guardarCuentas();
      renderizarListaCuenta();
      renderizarCatalogo();
    }
  });
}

function limpiarCuentaActual() {
  const c = cuentaActiva();
  if (c.items.length === 0 && !c.cliente) return;
  const backup = structuredClone(c);
  const cuentaId = c.id;
  c.cliente = "";
  c.items = [];
  c.descuentoValor = 0;
  c.pagoCon = "";
  c.mixtoV1 = "";
  c.mixtoV2 = "";
  c.abonoInicial = "";
  c.fechaCustom = "";
  c.horaCustom = "";
  guardarCuentas();
  renderizarListaCuenta();
  renderizarCatalogo();
  mostrarToast("Cuenta limpiada", {
    actionLabel: "Deshacer",
    onAction: () => {
      const idx = estadoCuentas.lista.findIndex((x) => x.id === cuentaId);
      if (idx === -1) return;
      estadoCuentas.lista[idx] = backup;
      guardarCuentas();
      renderizarListaCuenta();
      renderizarCatalogo();
    }
  });
}

function obtenerPagosMixtosCuenta(c, totalVenta) {
  const m1 = METODOS_BASE.includes(c.mixtoM1) ? c.mixtoM1 : "Yape";
  const m2 = METODOS_BASE.includes(c.mixtoM2) ? c.mixtoM2 : "Efectivo";
  const rawV1 = String(c.mixtoV1 ?? "").trim();
  const rawV2 = String(c.mixtoV2 ?? "").trim();
  const v1 = rawV1 !== "" ? Math.max(0, redondearMoneda(parseFloat(rawV1) || 0)) : 0;
  let v2 = 0;
  if (rawV2 !== "") {
    v2 = Math.max(0, redondearMoneda(parseFloat(rawV2) || 0));
  } else if (v1 > 0 && totalVenta > 0) {
    v2 = Math.max(0, redondearMoneda(totalVenta - v1));
  }
  const pagos = normalizarPagosMixtos([
    { metodo: m1, monto: v1 },
    { metodo: m2, monto: v2 }
  ]);
  const suma = redondearMoneda(v1 + v2);
  const diferencia = redondearMoneda(suma - totalVenta);
  return { m1, v1, m2, v2, pagos, suma, diferencia };
}

function cobrarYGuardarVenta() {
  const c = cuentaActiva();
  if (c.items.length === 0) {
    mostrarToast("Agrega productos a la cuenta primero");
    return;
  }

  const totales = calcularTotalesDeCuenta(c);
  const totalVenta = redondearMoneda(totales.totalVenta);
  const esFiado = c.metodoPago === "Fiado";
  const esMixto = c.metodoPago === "Mixto";

  let pagosMixtos = [];
  if (esMixto) {
    const infoMixto = obtenerPagosMixtosCuenta(c, totalVenta);
    if (infoMixto.pagos.length === 0 || infoMixto.suma <= 0) {
      mostrarToast("Ingresa los montos del pago mixto");
      if (elCuentaMixtoV1) elCuentaMixtoV1.focus();
      return;
    }
    if (infoMixto.diferencia < -0.005) {
      mostrarToast(`Falta ${formatearPrecio(Math.abs(infoMixto.diferencia))} para completar el pago mixto`);
      if (elCuentaMixtoV2) elCuentaMixtoV2.focus();
      return;
    }
    // Si pagó de más en efectivo (vuelto), ajustamos el efectivo registrado al total exacto
    if (infoMixto.diferencia > 0.005) {
      const idxEf = infoMixto.pagos.findIndex((p) => p.metodo === "Efectivo");
      if (idxEf !== -1 && infoMixto.pagos[idxEf].monto > infoMixto.diferencia) {
        infoMixto.pagos[idxEf].monto = redondearMoneda(infoMixto.pagos[idxEf].monto - infoMixto.diferencia);
      }
    }
    pagosMixtos = infoMixto.pagos;
  }

  const ahora = new Date();
  const hoy = fechaHoyISO();
  const fechaVenta = c.fechaCustom && /^\d{4}-\d{2}-\d{2}$/.test(c.fechaCustom) ? c.fechaCustom : hoy;
  const horaStr =
    c.horaCustom && /^\d{2}:\d{2}$/.test(c.horaCustom)
      ? formatearHora12h(c.horaCustom)
      : ahora.toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" });

  // Descontar stock automáticamente en productos con control de stock
  const itemsVenta = c.items.map((it) => {
    const { precio, esHelada } = precioEfectivoItem(it);
    let stockDescontado = false;
    if (it.productoId) {
      const prod = productos.find((p) => p.id === it.productoId);
      if (prod && prod.stock !== null) {
        prod.stock = Math.max(0, Number((prod.stock - it.cantidad).toFixed(3)));
        stockDescontado = true;
      }
    }
    return {
      productoId: it.productoId || null,
      nombreBase: it.nombre,
      nombre: esHelada ? `${it.nombre} (Helada)` : it.nombre,
      cantidad: it.cantidad,
      precio,
      subtotal: precio * it.cantidad,
      esHelada,
      stockDescontado
    };
  });
  guardarProductos();

  const abonoInicialRaw = esFiado ? redondearMoneda(parseFloat(c.abonoInicial)) : 0;
  const abonoMetodo = METODOS_BASE.includes(c.abonoMetodo) ? c.abonoMetodo : "Efectivo";

  const abonos = [];
  let pagado = !esFiado;
  let metodoFinal = c.metodoPago;
  let fechaPago = !esFiado ? fechaVenta : "";

  if (esMixto && pagosMixtos.length === 1) {
    metodoFinal = pagosMixtos[0].metodo;
    pagosMixtos = [];
  }

  if (esFiado && abonoInicialRaw > 0) {
    const montoAplicado = redondearMoneda(Math.min(totalVenta, abonoInicialRaw));
    abonos.push({
      id: generarId(),
      fecha: fechaVenta,
      hora: horaStr,
      monto: montoAplicado,
      metodo: abonoMetodo
    });
    if (totalVenta - montoAplicado <= 0.005) {
      pagado = true;
      metodoFinal = abonoMetodo;
      fechaPago = fechaVenta;
    }
  }

  const venta = {
    id: generarId(),
    fecha: fechaVenta,
    hora: horaStr,
    cliente: c.cliente.trim() || "Cliente",
    metodoPago: metodoFinal,
    fueFiado: esFiado,
    pagado,
    fechaPago,
    subtotal: totales.subtotalBruto,
    descuento: totales.descuentoMonto,
    total: totalVenta,
    ganancia: totales.totalGanancia,
    items: itemsVenta,
    ...(pagosMixtos.length > 0 ? { pagos: pagosMixtos } : {}),
    ...(abonos.length > 0 ? { abonos } : {})
  };

  registrarClienteSiNoExiste(venta.cliente);

  ventas.unshift(venta);
  if (fechaVenta !== hoy) {
    ventas.sort((a, b) => String(b.fecha || "").localeCompare(String(a.fecha || "")));
  }
  if (ventas.length > 500) ventas = ventas.slice(0, 500);
  guardarVentas();

  // Cerrar cuenta si hay varias, o limpiar si es la única
  if (estadoCuentas.lista.length > 1) {
    estadoCuentas.lista = estadoCuentas.lista.filter((item) => item.id !== c.id);
    estadoCuentas.activaId = estadoCuentas.lista[0].id;
  } else {
    c.cliente = "";
    c.items = [];
    c.descuentoValor = 0;
    c.pagoCon = "";
    c.mixtoV1 = "";
    c.mixtoV2 = "";
    c.abonoInicial = "";
    c.fechaCustom = "";
    c.horaCustom = "";
  }

  guardarCuentas();
  renderizarTodo();
  if (esFiado && !pagado && abonos.length > 0) {
    mostrarToast(
      `Fiado guardado (abonó ${formatearPrecio(abonos[0].monto)}, falta ${formatearPrecio(
        saldoPendienteVenta(venta)
      )})`
    );
  } else {
    mostrarToast(
      `Venta guardada (${formatearPrecio(venta.total)} · ${formatearResumenPagosVenta(
        venta,
        formatearPrecio
      )})`
    );
  }
}

function actualizarVuelto() {
  const c = cuentaActiva();
  const { totalVenta } = calcularTotalesDeCuenta(c);
  const esFiado = c.metodoPago === "Fiado";
  const esMixto = c.metodoPago === "Mixto";

  if (elCuentaVueltoBox) elCuentaVueltoBox.classList.toggle("hidden", esFiado || esMixto);
  if (elCuentaMixtoBox) elCuentaMixtoBox.classList.toggle("hidden", !esMixto);
  if (elCuentaAbonoBox) elCuentaAbonoBox.classList.toggle("hidden", !esFiado);

  if (esMixto) {
    const info = obtenerPagosMixtosCuenta(c, totalVenta);
    if (elCuentaMixtoV2 && String(c.mixtoV2 ?? "").trim() === "" && info.v1 > 0) {
      elCuentaMixtoV2.placeholder = `Resto: ${info.v2.toFixed(2)}`;
    } else if (elCuentaMixtoV2) {
      elCuentaMixtoV2.placeholder = "Resto automático";
    }
    if (elCuentaMixtoLabel && elCuentaMixtoEstado) {
      if (info.suma <= 0) {
        elCuentaMixtoLabel.textContent = "Suma:";
        elCuentaMixtoEstado.textContent = formatearPrecio(0);
        elCuentaMixtoEstado.className = "";
      } else if (Math.abs(info.diferencia) < 0.005) {
        elCuentaMixtoLabel.textContent = "Completo:";
        elCuentaMixtoEstado.textContent = `${info.m1} ${formatearPrecio(info.v1)} + ${info.m2} ${formatearPrecio(info.v2)}`;
        elCuentaMixtoEstado.className = "profit-positive";
      } else if (info.diferencia > 0) {
        elCuentaMixtoLabel.textContent = "Vuelto:";
        elCuentaMixtoEstado.textContent = formatearPrecio(info.diferencia);
        elCuentaMixtoEstado.className = "profit-positive";
      } else {
        elCuentaMixtoLabel.textContent = "Falta:";
        elCuentaMixtoEstado.textContent = formatearPrecio(Math.abs(info.diferencia));
        elCuentaMixtoEstado.className = "profit-negative";
      }
    }
    return;
  }

  if (esFiado) {
    const abono = Math.max(0, redondearMoneda(parseFloat(elCuentaAbonoInicial ? elCuentaAbonoInicial.value : c.abonoInicial) || 0));
    const resta = Math.max(0, redondearMoneda(totalVenta - abono));
    if (elCuentaAbonoResta) {
      if (abono >= totalVenta && totalVenta > 0) {
        elCuentaAbonoResta.textContent = "Cancelado completo";
        elCuentaAbonoResta.className = "profit-positive";
      } else {
        elCuentaAbonoResta.textContent = formatearPrecio(resta);
        elCuentaAbonoResta.className = resta > 0 ? "profit-negative" : "profit-positive";
      }
    }
    return;
  }

  const pagoCon = parseFloat(elCuentaPagoCon.value);

  if (Number.isNaN(pagoCon) || pagoCon <= 0) {
    elCuentaVuelto.textContent = formatearPrecio(0);
    elCuentaVuelto.className = "";
    return;
  }

  const diferencia = pagoCon - totalVenta;
  if (diferencia >= 0) {
    elCuentaVuelto.textContent = formatearPrecio(diferencia);
    elCuentaVuelto.className = "profit-positive";
  } else {
    elCuentaVuelto.textContent = `Falta ${formatearPrecio(Math.abs(diferencia))}`;
    elCuentaVuelto.className = "profit-negative";
  }
}

function renderizarSugerenciasClientes(forzarMostrar = false) {
  if (!elCuentaClientesSug) return;
  const estaEnfocado = document.activeElement === elCuentaCliente;
  if (!forzarMostrar && !estaEnfocado) {
    elCuentaClientesSug.classList.add("hidden");
    return;
  }

  const q = normalizarBusqueda(elCuentaCliente.value);
  elCuentaClientesSug.innerHTML = "";

  if (clientes.length === 0) {
    elCuentaClientesSug.classList.add("hidden");
    return;
  }

  const exacto = clientes.some((c) => normalizarBusqueda(c.nombre) === q && q);
  if (exacto) {
    elCuentaClientesSug.classList.add("hidden");
    return;
  }

  const coincidencias = clientes
    .filter((c) => {
      if (!q) return true;
      return (
        normalizarBusqueda(c.nombre).includes(q) ||
        String(c.telefono || "").includes(q)
      );
    })
    .slice(0, 6);

  if (coincidencias.length === 0) {
    elCuentaClientesSug.classList.add("hidden");
    return;
  }

  coincidencias.forEach((cli) => {
    const deuda = deudaFiadoCliente(cli.nombre);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "client-chip";
    const nameSpan = document.createElement("span");
    nameSpan.textContent = cli.nombre;
    btn.appendChild(nameSpan);
    if (deuda.total > 0) {
      const debtSpan = document.createElement("span");
      debtSpan.className = "client-chip-debt";
      debtSpan.textContent = `Debe ${formatearPrecio(deuda.total)}`;
      btn.appendChild(debtSpan);
    }
    btn.addEventListener("click", () => {
      cuentaActiva().cliente = cli.nombre;
      elCuentaCliente.value = cli.nombre;
      guardarCuentas();
      renderizarTabsCuentas();
      elCuentaClientesSug.classList.add("hidden");
    });
    elCuentaClientesSug.appendChild(btn);
  });

  elCuentaClientesSug.classList.remove("hidden");
}

function renderizarSugerenciasCuenta() {
  const q = elCuentaBuscar.value.trim();

  if (elBtnToggleFavoritosLista) {
    elBtnToggleFavoritosLista.classList.toggle("active", mostrarFavoritosLista && !q);
    elBtnToggleFavoritosLista.setAttribute("aria-expanded", String(mostrarFavoritosLista && !q));
    elBtnToggleFavoritosLista.textContent =
      mostrarFavoritosLista && !q ? "★ Ocultar favoritos" : "★ Favoritos rápidos";
  }

  // Ocultar atajos por defecto para no ocupar pantalla al despachar
  if (!q && !mostrarFavoritosLista) {
    elCuentaSugerencias.innerHTML = "";
    elCuentaSugerencias.classList.add("hidden");
    return;
  }

  const limite = q ? 10 : 6;
  let listaBase = productos;
  if (!q) {
    const favs = productos.filter((p) => p.favorito);
    listaBase = favs.length > 0 ? favs : productos;
  }

  const coincidencias = [...listaBase]
    .filter((p) => coincideBusquedaProducto(p, q))
    .sort((a, b) => {
      if (a.favorito !== b.favorito) return a.favorito ? -1 : 1;
      return a.nombre.localeCompare(b.nombre, "es");
    })
    .slice(0, limite);

  elCuentaSugerencias.innerHTML = "";
  if (coincidencias.length === 0) {
    elCuentaSugerencias.classList.add("hidden");
    return;
  }

  coincidencias.forEach((prod) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "quick-pick-btn";
    btn.innerHTML = `
      <span class="quick-pick-left">${SVG_PLUS}<span class="quick-pick-name">${prod.favorito ? "★ " : ""}${prod.nombre}</span></span>
      <span class="quick-pick-price">${formatearPrecio(prod.precioVenta)}</span>
    `;
    btn.addEventListener("click", () => {
      agregarProductoACuenta(prod);
      elCuentaBuscar.value = "";
      renderizarSugerenciasCuenta();
    });
    elCuentaSugerencias.appendChild(btn);
  });
  elCuentaSugerencias.classList.remove("hidden");
}

function renderizarListaCuenta() {
  const c = cuentaActiva();
  renderizarTabsCuentas();
  elCuentaCliente.value = c.cliente;
  elCuentaDescTipo.value = c.descuentoTipo;
  elCuentaDescValor.value = c.descuentoValor > 0 ? String(c.descuentoValor) : "";
  elCuentaPagoCon.value = c.pagoCon;
  if (elCuentaMixtoM1) elCuentaMixtoM1.value = c.mixtoM1 || "Yape";
  if (elCuentaMixtoV1) elCuentaMixtoV1.value = c.mixtoV1 || "";
  if (elCuentaMixtoM2) elCuentaMixtoM2.value = c.mixtoM2 || "Efectivo";
  if (elCuentaMixtoV2) elCuentaMixtoV2.value = c.mixtoV2 || "";
  if (elCuentaAbonoInicial) elCuentaAbonoInicial.value = c.abonoInicial || "";
  if (elCuentaAbonoMetodo) elCuentaAbonoMetodo.value = c.abonoMetodo || "Efectivo";
  if (elCuentaFechaCustom) elCuentaFechaCustom.value = c.fechaCustom || "";
  if (elCuentaHoraCustom) elCuentaHoraCustom.value = c.horaCustom || "";
  if (elCuentaFechaBox && elCuentaFechaSummary) {
    const tieneCustom = Boolean(c.fechaCustom || c.horaCustom);
    elCuentaFechaBox.classList.toggle("has-custom-date", tieneCustom);
    if (tieneCustom) {
      const fTxt = c.fechaCustom ? formatearFechaCorta(c.fechaCustom) : "Hoy";
      const hTxt = c.horaCustom ? ` · ${formatearHora12h(c.horaCustom)}` : "";
      elCuentaFechaSummary.textContent = `Fecha de registro: ${fTxt}${hTxt}`;
    } else {
      elCuentaFechaSummary.textContent = "Fecha y hora pasada (opcional)";
    }
  }

  elCuentaMetodos.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.pay === c.metodoPago);
  });

  renderizarSugerenciasClientes(false);
  renderizarSugerenciasCuenta();
  elCuentaItems.innerHTML = "";

  if (c.items.length === 0) {
    elCuentaVacia.classList.remove("hidden");
  } else {
    elCuentaVacia.classList.add("hidden");

    c.items.forEach((item) => {
      const { precio, aplicaMayor, esHelada, recargoHelada } = precioEfectivoItem(item);
      const subtotal = precio * item.cantidad;
      const row = document.createElement("div");
      row.className = "cuenta-item";

      const info = document.createElement("div");
      info.className = "cuenta-item-info";
      const name = document.createElement("div");
      name.className = "cuenta-item-name";
      const nameSpan = document.createElement("span");
      nameSpan.textContent = item.nombre;
      name.appendChild(nameSpan);
      if (aplicaMayor) {
        const mayorPill = document.createElement("span");
        mayorPill.className = "wholesale-pill";
        mayorPill.textContent = "Por mayor";
        name.appendChild(mayorPill);
      }
      if (esHelada) {
        const coldPill = document.createElement("span");
        coldPill.className = "cold-pill";
        coldPill.textContent = `Helada +${formatearPrecio(recargoHelada)}`;
        name.appendChild(coldPill);
      }

      const unit = document.createElement("div");
      unit.className = "cuenta-item-unit";
      const prodRef = item.productoId ? productos.find((p) => p.id === item.productoId) : null;
      unit.textContent = `${formatearPrecio(precio)} c/u · ${item.unidad}`;
      if (prodRef && prodRef.stock !== null) {
        const quedaran = Number((prodRef.stock - item.cantidad).toFixed(3));
        unit.append(document.createTextNode(" · "));
        const stockSpan = document.createElement("span");
        if (quedaran < 0) {
          stockSpan.className = "profit-negative";
          stockSpan.textContent = `Stock: ${formatearCantidad(prodRef.stock)} (insuficiente)`;
        } else {
          stockSpan.textContent = `Stock: ${formatearCantidad(prodRef.stock)} → quedarán ${formatearCantidad(quedaran)}`;
        }
        unit.append(stockSpan);
      }
      info.append(name, unit);

      const recargoProd = prodRef ? obtenerRecargoHelada(prodRef) : 0;
      const admiteHelada =
        item.esBebida ||
        item.esHelada ||
        item.recargoHelada > 0 ||
        (prodRef && (esCategoriaBebida(prodRef.categoria) || recargoProd > 0));
      if (admiteHelada) {
        const recargoMostrar =
          item.recargoHelada > 0
            ? item.recargoHelada
            : recargoProd > 0
            ? recargoProd
            : Number(ajustes.recargoHelada ?? DEFAULT_SETTINGS.recargoHelada) || 0.2;

        const coldRow = document.createElement("div");
        coldRow.className = "cold-toggle-row";

        const btnCold = document.createElement("button");
        btnCold.type = "button";
        btnCold.className = `cold-toggle-btn ${item.esHelada ? "active" : ""}`;
        btnCold.setAttribute("aria-pressed", String(Boolean(item.esHelada)));
        btnCold.innerHTML = `${item.esHelada ? "✓ " : ""}${SVG_SNOWFLAKE}<span>Helada (+${formatearPrecio(recargoMostrar)})</span>`;
        btnCold.addEventListener("click", () => toggleHeladaItem(item.id));
        coldRow.appendChild(btnCold);

        if (item.esHelada) {
          const ratesWrap = document.createElement("div");
          ratesWrap.className = "cold-rate-chips";
          [0.2, 0.3, 0.4, 0.5].forEach((monto) => {
            const chip = document.createElement("button");
            chip.type = "button";
            chip.className = `cold-rate-chip ${
              Math.abs(recargoMostrar - monto) < 0.001 ? "active" : ""
            }`;
            chip.textContent = `+${monto.toFixed(2)}`;
            chip.title = `Cambiar recargo helada a +${formatearPrecio(monto)}`;
            chip.addEventListener("click", () => cambiarRecargoHeladaItem(item.id, monto));
            ratesWrap.appendChild(chip);
          });
          coldRow.appendChild(ratesWrap);
        }

        info.appendChild(coldRow);
      }

      const esGranel = esUnidadGranelKg(item.unidad);
      const modoGramos = esGranel && item.unidadGranel === "g";
      if (esGranel) {
        const granelBar = document.createElement("div");
        granelBar.className = "granel-inline-bar";

        const toggleWrap = document.createElement("div");
        toggleWrap.className = "granel-inline-toggle";
        toggleWrap.setAttribute("role", "group");
        toggleWrap.setAttribute("aria-label", "Cambiar entre kilogramos y gramos");

        [
          { key: "kg", label: "Kg" },
          { key: "g", label: "g" }
        ].forEach((u) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = `granel-inline-unit ${(item.unidadGranel || "kg") === u.key ? "is-active" : ""}`;
          b.textContent = u.label;
          b.title = u.key === "g" ? "Ingresar y ver en gramos" : "Ingresar y ver en kilogramos";
          b.addEventListener("click", () => {
            item.unidadGranel = u.key;
            guardarCuentas();
            renderizarListaCuenta();
          });
          toggleWrap.appendChild(b);
        });

        const chipCalc = document.createElement("button");
        chipCalc.type = "button";
        chipCalc.className = "granel-inline-chip";
        chipCalc.textContent = `Por ${ajustes.moneda}`;
        chipCalc.title = `Poner un precio en ${ajustes.moneda} para saber cuántos ${modoGramos ? "gramos" : "kilos"} dar`;
        chipCalc.addEventListener("click", () => abrirModalMonto(item));

        granelBar.append(toggleWrap, chipCalc);

        const pesoEquiv = document.createElement("span");
        pesoEquiv.className = "help-text";
        pesoEquiv.textContent = modoGramos
          ? `(${formatearCantidad(item.cantidad)} Kg)`
          : `(${Math.round(item.cantidad * 1000)} g)`;
        granelBar.appendChild(pesoEquiv);

        info.appendChild(granelBar);
      }

      const controls = document.createElement("div");
      controls.className = "cuenta-item-controls";

      const qtyBox = document.createElement("div");
      qtyBox.className = "qty-control";
      const pasoQty = esGranel ? (modoGramos ? 0.05 : 1) : 1;

      const btnMenos = document.createElement("button");
      btnMenos.type = "button";
      btnMenos.className = "qty-btn";
      btnMenos.textContent = "−";
      btnMenos.title = modoGramos ? "Restar 50 g" : "Restar 1";
      btnMenos.addEventListener("click", () =>
        actualizarCantidadItem(item.id, Number((item.cantidad - pasoQty).toFixed(3)))
      );

      const inputQty = document.createElement("input");
      inputQty.type = "number";
      inputQty.className = "qty-input";
      if (modoGramos) {
        inputQty.min = "1";
        inputQty.step = "10";
        inputQty.value = String(Math.max(1, Math.round(item.cantidad * 1000)));
        inputQty.title = "Cantidad en gramos";
        inputQty.addEventListener("change", () => {
          const g = parseFloat(inputQty.value);
          actualizarCantidadItem(item.id, Number.isNaN(g) ? 0 : Number((g / 1000).toFixed(3)));
        });
      } else {
        inputQty.min = "0.01";
        inputQty.step = esGranel ? "0.1" : "0.1";
        inputQty.value = formatearCantidad(item.cantidad);
        inputQty.addEventListener("change", () =>
          actualizarCantidadItem(item.id, parseFloat(inputQty.value))
        );
      }

      const btnMas = document.createElement("button");
      btnMas.type = "button";
      btnMas.className = "qty-btn";
      btnMas.textContent = "+";
      btnMas.title = modoGramos ? "Sumar 50 g" : "Sumar 1";
      btnMas.addEventListener("click", () =>
        actualizarCantidadItem(item.id, Number((item.cantidad + pasoQty).toFixed(3)))
      );

      qtyBox.append(btnMenos, inputQty, btnMas);

      const btnMonto = document.createElement("button");
      btnMonto.type = "button";
      btnMonto.className = "btn-icon";
      btnMonto.textContent = ajustes.moneda;
      btnMonto.title = esGranel
        ? `Poner precio en ${ajustes.moneda} y calcular en ${modoGramos ? "gramos" : "Kg"}`
        : `Calcular por monto en ${ajustes.moneda} (ej. ${ajustes.moneda} 2.00)`;
      btnMonto.addEventListener("click", () => abrirModalMonto(item));

      const elSub = document.createElement("div");
      elSub.className = "cuenta-subtotal";
      elSub.textContent = formatearPrecio(subtotal);

      const btnQuitar = document.createElement("button");
      btnQuitar.type = "button";
      btnQuitar.className = "btn-icon delete";
      btnQuitar.innerHTML = SVG_TRASH;
      btnQuitar.title = "Quitar de la lista";
      btnQuitar.addEventListener("click", () => eliminarItemDeCuenta(item.id));

      controls.append(qtyBox, btnMonto, elSub, btnQuitar);
      row.append(info, controls);
      elCuentaItems.appendChild(row);
    });
  }

  const { subtotalBruto, totalVenta, totalGanancia, totalUnidades, cantidadLineas } =
    calcularTotalesDeCuenta(c);

  elCuentaContadorItems.textContent = `${cantidadLineas} ${cantidadLineas === 1 ? "item" : "items"}`;
  elCuentaSubtotalBruto.textContent = formatearPrecio(subtotalBruto);
  elCuentaTotalCobrar.textContent = formatearPrecio(totalVenta);
  elCuentaTotalUnidades.textContent = formatearCantidad(totalUnidades);
  elCuentaTotalGanancia.textContent = formatearPrecio(totalGanancia);
  elCuentaTotalGanancia.className =
    totalGanancia >= 0 ? "profit-positive" : "profit-negative";

  if (elCuentaResumenRapido) {
    if (cantidadLineas > 0) {
      elCuentaRapidoTotal.textContent = formatearPrecio(totalVenta);
      elCuentaRapidoMeta.textContent = `${cantidadLineas} ${
        cantidadLineas === 1 ? "item" : "items"
      } · ${formatearCantidad(totalUnidades)} unid.`;
      elCuentaResumenRapido.classList.remove("hidden");
    } else {
      elCuentaResumenRapido.classList.add("hidden");
    }
  }

  actualizarVuelto();
  actualizarBadgesCuenta();
}

function obtenerEtiquetaMetodoCuenta(c, totalVenta) {
  if (c.metodoPago === "Mixto") {
    const info = obtenerPagosMixtosCuenta(c, totalVenta);
    if (info.pagos.length > 0) {
      return `Mixto (${info.pagos.map((p) => `${p.metodo} ${formatearPrecio(p.monto)}`).join(" + ")})`;
    }
  }
  return c.metodoPago;
}

function construirTextoCuentita(c = cuentaActiva()) {
  const { subtotalBruto, descuentoMonto, totalVenta } = calcularTotalesDeCuenta(c);
  const prefijo = ajustes.nombreTienda ? `*${ajustes.nombreTienda}* — ` : "";
  const encabezado = c.cliente.trim()
    ? `${prefijo}Cuenta de *${c.cliente.trim()}*`
    : `${prefijo}Cuenta de compra`;

  const lineas = c.items.map((it) => {
    const { precio, esHelada } = precioEfectivoItem(it);
    const sub = precio * it.cantidad;
    const etiqueta = esHelada ? `${it.nombre} (Helada)` : it.nombre;
    return `• ${formatearCantidad(it.cantidad)} x ${etiqueta} (${formatearPrecio(precio)}) = *${formatearPrecio(sub)}*`;
  });

  const extraDesc =
    descuentoMonto > 0
      ? `\nSubtotal: ${formatearPrecio(subtotalBruto)}\nDescuento: -${formatearPrecio(descuentoMonto)}`
      : "";

  const metodoTxt = obtenerEtiquetaMetodoCuenta(c, totalVenta);
  return `${encabezado}\n\n${lineas.join("\n")}${extraDesc}\n\n*Total a pagar: ${formatearPrecio(totalVenta)}* (${metodoTxt})`;
}

function construirDatosTicketCuenta(c = cuentaActiva()) {
  const { subtotalBruto, descuentoMonto, totalVenta } = calcularTotalesDeCuenta(c);
  const items = c.items.map((it) => {
    const { precio, esHelada } = precioEfectivoItem(it);
    return {
      nombre: esHelada ? `${it.nombre} (Helada)` : it.nombre,
      cantidad: it.cantidad,
      precio,
      subtotal: precio * it.cantidad
    };
  });
  const fechaStr = c.fechaCustom ? formatearFechaCorta(c.fechaCustom) : formatearFechaCorta(fechaHoyISO());
  const horaStr = c.horaCustom
    ? formatearHora12h(c.horaCustom)
    : new Date().toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" });

  return {
    nombreTienda: ajustes.nombreTienda || "PrecioTienda",
    cliente: c.cliente.trim() || "Cliente",
    fechaTexto: `${fechaStr} · ${horaStr}`,
    metodoTexto: obtenerEtiquetaMetodoCuenta(c, totalVenta),
    items,
    subtotal: subtotalBruto,
    descuento: descuentoMonto,
    total: totalVenta,
    esFiadoPendiente: c.metodoPago === "Fiado",
    formatearPrecio,
    formatearCantidad
  };
}

function limpiarVistaPreviaTicket() {
  if (ticketActualUrl) {
    URL.revokeObjectURL(ticketActualUrl);
    ticketActualUrl = "";
  }
  ticketActualBlob = null;
  ticketActualDatos = null;
}

async function abrirVistaPreviaTicket(datos) {
  try {
    const blob = await generarTicketPNGBlob(datos);
    limpiarVistaPreviaTicket();
    ticketActualDatos = datos;
    ticketActualBlob = blob;
    ticketActualUrl = URL.createObjectURL(blob);
    if (elTicketPreviewImg) {
      elTicketPreviewImg.src = ticketActualUrl;
    }
    if (elModalTicket) {
      elModalTicket.showModal();
    } else {
      await compartirTicketBlob(blob, datos);
    }
  } catch (err) {
    mostrarToast("No se pudo generar el ticket");
  }
}

async function compartirTicketCuentaPNG() {
  const c = cuentaActiva();
  if (c.items.length === 0) {
    mostrarToast("Agrega productos a la cuenta primero");
    return;
  }
  await abrirVistaPreviaTicket(construirDatosTicketCuenta(c));
}

function compartirCuentaWhatsApp() {
  const c = cuentaActiva();
  if (c.items.length === 0) {
    mostrarToast("Agrega productos a la cuenta primero");
    return;
  }
  window.open(obtenerUrlWhatsApp(construirTextoCuentita(c), c.cliente), "_blank", "noopener");
}

async function copiarCuenta() {
  const c = cuentaActiva();
  if (c.items.length === 0) {
    mostrarToast("Agrega productos a la cuenta primero");
    return;
  }
  const texto = construirTextoCuentita(c);
  try {
    await navigator.clipboard.writeText(texto);
    mostrarToast("Cuentita copiada al portapapeles");
  } catch (err) {
    window.open(obtenerUrlWhatsApp(texto, c.cliente), "_blank", "noopener");
  }
}

// --- Modal Por Monto / Calculadora a Granel ---
let montoModoUltimo = "monto"; // "monto" | "peso"
let granelUnidadModal = "kg"; // "kg" | "g"

function aplicarUnidadGranelModal(nuevaUnidad, recalcularDesdeMonto = true) {
  granelUnidadModal = nuevaUnidad === "g" ? "g" : "kg";
  elGranelUnidadBtns.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.granelUnidad === granelUnidadModal);
  });
  if (elGranelPesoLabel) {
    elGranelPesoLabel.textContent =
      granelUnidadModal === "g" ? "Cantidad a dar (gramos)" : "Cantidad a dar (Kg)";
  }
  if (elGranelGramos) {
    if (granelUnidadModal === "g") {
      elGranelGramos.min = "1";
      elGranelGramos.step = "10";
      elGranelGramos.placeholder = "Ej. 500";
    } else {
      elGranelGramos.min = "0.001";
      elGranelGramos.step = "0.1";
      elGranelGramos.placeholder = "Ej. 0.5";
    }
  }
  if (recalcularDesdeMonto) {
    actualizarPreviewMonto("monto");
  }
}

function actualizarChipsActivosGranel(monto) {
  elGranelMontosBtns.forEach((btn) => {
    const val = parseFloat(btn.dataset.granelMonto);
    btn.classList.toggle("is-active", Math.abs(monto - val) < 0.01);
  });
}

function abrirModalMonto(item) {
  const { precio } = precioEfectivoItem(item);
  if (precio <= 0) {
    mostrarToast("Este producto tiene precio 0");
    return;
  }
  const esGranel = esUnidadGranelKg(item.unidad);
  montoModoUltimo = "monto";
  elMontoItemId.value = item.id;
  if (elMontoModalTitulo) {
    elMontoModalTitulo.textContent = esGranel ? "Calculadora a granel" : "Calcular por monto";
  }
  elMontoInfo.textContent = `${item.nombre} — ${formatearPrecio(precio)} por ${item.unidad}`;

  if (elGranelPesosWrap) elGranelPesosWrap.classList.toggle("hidden", !esGranel);
  if (elGranelPesoInputGroup) elGranelPesoInputGroup.classList.toggle("hidden", !esGranel);

  elGranelMontosBtns.forEach((btn) => {
    const val = btn.dataset.granelMonto;
    btn.textContent = `${ajustes.moneda} ${val}`;
  });

  const montoInicial = redondearMoneda(precio * item.cantidad);
  elMontoValor.value = montoInicial.toFixed(2);

  if (esGranel) {
    const unidadInicial = item.unidadGranel === "g" ? "g" : "kg";
    aplicarUnidadGranelModal(unidadInicial, false);
  }

  actualizarPreviewMonto("monto");
  elModalMonto.showModal();
  elMontoValor.select();
}

function actualizarPreviewMonto(origen = "monto") {
  const c = cuentaActiva();
  const item = c.items.find((it) => it.id === elMontoItemId.value);
  if (!item) return;
  const { precio } = precioEfectivoItem(item);
  const esGranel = esUnidadGranelKg(item.unidad);
  montoModoUltimo = origen;

  let monto = 0;
  let cantKg = 0;

  if (esGranel && origen === "peso" && elGranelGramos) {
    const valPeso = Math.max(0, parseFloat(elGranelGramos.value) || 0);
    cantKg = granelUnidadModal === "g" ? valPeso / 1000 : valPeso;
    monto = redondearMoneda(cantKg * precio);
    elMontoValor.value = monto > 0 ? monto.toFixed(2) : "";
  } else {
    monto = Math.max(0, parseFloat(elMontoValor.value) || 0);
    cantKg = precio > 0 ? monto / precio : 0;
    if (esGranel && elGranelGramos) {
      if (cantKg > 0) {
        elGranelGramos.value =
          granelUnidadModal === "g"
            ? String(Math.round(cantKg * 1000))
            : String(Number(cantKg.toFixed(3)));
      } else {
        elGranelGramos.value = "";
      }
    }
  }

  if (esGranel) {
    const gramosExactos = Math.round(cantKg * 1000);
    const textoDar =
      granelUnidadModal === "g"
        ? `${gramosExactos} g (${formatearCantidad(cantKg)} Kg)`
        : `${formatearCantidad(cantKg)} Kg (${gramosExactos} g)`;
    elMontoPreview.innerHTML = `Debes dar: <strong>${textoDar}</strong> · Cobrar: <strong>${formatearPrecio(monto)}</strong>`;
  } else {
    elMontoPreview.innerHTML = `Cantidad calculada: <strong>${formatearCantidad(cantKg)} ${item.unidad}</strong> · Total: <strong>${formatearPrecio(monto)}</strong>`;
  }
  actualizarChipsActivosGranel(monto);
}

function aplicarPorMonto(event) {
  event.preventDefault();
  const c = cuentaActiva();
  const item = c.items.find((it) => it.id === elMontoItemId.value);
  if (!item) return;
  const { precio } = precioEfectivoItem(item);
  if (precio <= 0) return;

  const esGranel = esUnidadGranelKg(item.unidad);
  let nuevaCantidad = 0;
  let montoAplicado = 0;

  if (esGranel && montoModoUltimo === "peso" && elGranelGramos) {
    const valPeso = parseFloat(elGranelGramos.value);
    if (Number.isNaN(valPeso) || valPeso <= 0) return;
    nuevaCantidad =
      granelUnidadModal === "g"
        ? Number((valPeso / 1000).toFixed(3))
        : Number(valPeso.toFixed(3));
    montoAplicado = redondearMoneda(nuevaCantidad * precio);
  } else {
    const monto = parseFloat(elMontoValor.value);
    if (Number.isNaN(monto) || monto <= 0) return;
    nuevaCantidad = Number((monto / precio).toFixed(3));
    montoAplicado = redondearMoneda(monto);
  }

  if (esGranel) {
    item.unidadGranel = granelUnidadModal;
  }

  elModalMonto.close();
  actualizarCantidadItem(item.id, nuevaCantidad);
  const textoPeso =
    granelUnidadModal === "g"
      ? `${Math.round(nuevaCantidad * 1000)} g`
      : `${formatearCantidad(nuevaCantidad)} Kg`;
  mostrarToast(
    esGranel
      ? `Ajustado: ${textoPeso} (${formatearPrecio(montoAplicado)})`
      : `Ajustado a ${formatearPrecio(montoAplicado)}`
  );
}

// --- Modal Agregar Fiado Pasado ---
function abrirModalFiadoPasado(clientePreseleccionado = "") {
  if (!elModalFiadoPasado) return;
  if (elDatalistClientesFiado) {
    elDatalistClientesFiado.innerHTML = "";
    clientes.forEach((cli) => {
      const opt = document.createElement("option");
      opt.value = cli.nombre;
      elDatalistClientesFiado.appendChild(opt);
    });
  }

  elFiadoPasadoCliente.value = clientePreseleccionado || "";
  const ayer = new Date();
  ayer.setDate(ayer.getDate() - 1);
  elFiadoPasadoFecha.value = ayer.toISOString().slice(0, 10);
  if (elFiadoPasadoHora) elFiadoPasadoHora.value = "";
  elFiadoPasadoMonto.value = "";
  elFiadoPasadoAbono.value = "";
  elFiadoPasadoAbonoMetodo.value = "Efectivo";
  elFiadoPasadoDetalle.value = "";
  actualizarPreviewFiadoPasado();

  elModalFiadoPasado.showModal();
  if (clientePreseleccionado) {
    elFiadoPasadoMonto.focus();
  } else {
    elFiadoPasadoCliente.focus();
  }
}

function actualizarPreviewFiadoPasado() {
  if (!elFiadoPasadoPreview) return;
  const monto = Math.max(0, redondearMoneda(parseFloat(elFiadoPasadoMonto.value) || 0));
  const abono = Math.max(0, redondearMoneda(parseFloat(elFiadoPasadoAbono.value) || 0));
  const resta = Math.max(0, redondearMoneda(monto - abono));
  if (monto > 0 && abono >= monto) {
    elFiadoPasadoPreview.innerHTML = `Estado: <strong class="profit-positive">Ya cancelado completo (${formatearPrecio(monto)})</strong>`;
  } else if (abono > 0) {
    elFiadoPasadoPreview.innerHTML = `Total ${formatearPrecio(monto)} − Abonó ${formatearPrecio(abono)} → Queda debiendo: <strong class="profit-negative">${formatearPrecio(resta)}</strong>`;
  } else {
    elFiadoPasadoPreview.innerHTML = `Queda debiendo: <strong class="profit-negative">${formatearPrecio(resta)}</strong>`;
  }
}

function guardarFiadoPasado(event) {
  event.preventDefault();
  const cliente = elFiadoPasadoCliente.value.trim();
  const fecha = elFiadoPasadoFecha.value || fechaHoyISO();
  const hora =
    elFiadoPasadoHora && elFiadoPasadoHora.value && /^\d{2}:\d{2}$/.test(elFiadoPasadoHora.value)
      ? formatearHora12h(elFiadoPasadoHora.value)
      : "Anterior";
  const monto = redondearMoneda(parseFloat(elFiadoPasadoMonto.value));
  const abonoRaw = Math.max(0, redondearMoneda(parseFloat(elFiadoPasadoAbono.value) || 0));
  const abonoMetodo = ["Efectivo", "Yape", "Plin"].includes(elFiadoPasadoAbonoMetodo.value)
    ? elFiadoPasadoAbonoMetodo.value
    : "Efectivo";
  const detalle = elFiadoPasadoDetalle.value.trim() || "Cuenta fiada anterior";

  if (!cliente || Number.isNaN(monto) || monto <= 0) {
    mostrarToast("Ingresa el cliente y el monto del fiado");
    return;
  }

  const abonos = [];
  let pagado = false;
  let metodoFinal = "Fiado";
  let fechaPago = "";

  if (abonoRaw > 0) {
    const montoAplicado = redondearMoneda(Math.min(monto, abonoRaw));
    abonos.push({
      id: generarId(),
      fecha,
      hora: "Previo",
      monto: montoAplicado,
      metodo: abonoMetodo
    });
    if (monto - montoAplicado <= 0.005) {
      pagado = true;
      metodoFinal = abonoMetodo;
      fechaPago = fechaHoyISO();
    }
  }

  const venta = {
    id: generarId(),
    fecha,
    hora,
    cliente,
    metodoPago: metodoFinal,
    fueFiado: true,
    esFiadoPasado: true,
    pagado,
    fechaPago,
    subtotal: monto,
    descuento: 0,
    total: monto,
    ganancia: 0,
    items: [
      {
        productoId: null,
        nombreBase: detalle,
        nombre: detalle,
        cantidad: 1,
        precio: monto,
        subtotal: monto,
        esHelada: false,
        stockDescontado: false
      }
    ],
    ...(abonos.length > 0 ? { abonos } : {})
  };

  registrarClienteSiNoExiste(cliente);
  ventas.unshift(venta);
  ventas.sort((a, b) => String(b.fecha || "").localeCompare(String(a.fecha || "")));
  if (ventas.length > 500) ventas = ventas.slice(0, 500);
  guardarVentas();

  elModalFiadoPasado.close();
  renderizarResumen();
  renderizarSugerenciasClientes();
  if (clienteDetalleActualId && elModalClientes && elModalClientes.open) {
    abrirDetalleCliente(clienteDetalleActualId);
  }

  const saldo = saldoPendienteVenta(venta);
  mostrarToast(
    pagado
      ? `Cuenta pasada de ${cliente} guardada como pagada`
      : `Fiado pasado de ${cliente} agregado (${formatearPrecio(saldo)} pendiente)`
  );
}

// --- Modal Pegar Cuentita / Lista desde WhatsApp o Notas (v2.8.0) ---
let itemsPegarCuentita = [];
let clientePegarDetectado = "";

function esLineaIgnorableCuentita(lineaNorm) {
  if (!lineaNorm || lineaNorm.length < 2) return true;
  if (
    /^(hola|buen(?:os|as)\s+(?:dias|tardes|noches)|gracias|muchas gracias|por favor|porfa|saludos|ok|vale|listo|bendiciones|apuntame|anotame|me das|me puedes dar|quiero|necesito|pedido|lista|mi lista|cuentita|cuenta de compra)\b/.test(
      lineaNorm
    ) &&
    lineaNorm.split(" ").length <= 6
  ) {
    return true;
  }
  if (/^(total|subtotal|descuento|vuelto|efectivo|yape|plin|fiado|pagado|falta pagar|abonado)\b/.test(lineaNorm)) {
    return true;
  }
  return false;
}

function buscarCoincidenciasPedido(consultaRaw, precioObjetivo = null) {
  const consulta = normalizarBusqueda(consultaRaw);
  if (!consulta) return [];
  const rawTokens = consulta.split(" ").filter(Boolean);
  const palabrasClave = rawTokens.filter((t) => t.length >= 2 && !/^\d+(?:\.\d+)?$/.test(t));
  const tokensExtra = rawTokens.filter((t) => !palabrasClave.includes(t));

  // Si no hay ninguna palabra real (>= 2 letras), no adivinar al azar
  if (palabrasClave.length === 0) return [];

  const puntuados = [];
  productos.forEach((p) => {
    const nombreNorm = normalizarBusqueda(p.nombre);
    const nombreCompacto = nombreNorm.replace(/\s+/g, "");
    const palabrasNombre = nombreNorm.split(" ").filter(Boolean);

    let aciertosPalabra = 0;
    palabrasClave.forEach((tk) => {
      if (coincideTokenConProducto(tk, nombreNorm, nombreCompacto, palabrasNombre)) {
        aciertosPalabra++;
      }
    });

    // Exigir que al menos la primera palabra principal o >= 60% de las palabras clave coincidan en el NOMBRE
    if (aciertosPalabra === 0) return;
    if (palabrasClave.length >= 2 && aciertosPalabra < Math.ceil(palabrasClave.length * 0.6)) return;

    let aciertosExtra = 0;
    tokensExtra.forEach((tk) => {
      // Un token de 1 letra (ej. "v" en "soda v") solo cuenta si coincide como palabra inicial o exacta
      if (tk.length === 1) {
        if (palabrasNombre.some((w) => w === tk || w.startsWith(tk))) aciertosExtra++;
      } else if (coincideTokenConProducto(tk, nombreNorm, nombreCompacto, palabrasNombre)) {
        aciertosExtra++;
      }
    });

    let score = aciertosPalabra * 100 + aciertosExtra * 25;
    if (nombreNorm === consulta) score += 300;
    else if (nombreNorm.includes(consulta)) score += 80;
    if (aciertosPalabra === palabrasClave.length && aciertosExtra === tokensExtra.length) {
      score += 60;
    }

    // Desempate por cercanía de precio si la línea traía precio explícito
    if (precioObjetivo !== null && precioObjetivo > 0 && Number(p.precioVenta) > 0) {
      const diff = Math.abs(Number(p.precioVenta) - precioObjetivo);
      if (diff < 0.05) score += 40;
      else if (diff <= 0.5) score += 15;
    }

    puntuados.push({ p, score });
  });

  puntuados.sort((a, b) => b.score - a.score || a.p.nombre.localeCompare(b.p.nombre, "es"));
  return puntuados.slice(0, 12).map((x) => x.p);
}

function parsearLineaPedidoCuentita(lineaRaw) {
  let limpia = String(lineaRaw || "").trim();
  if (!limpia) return null;

  // Quitar viñetas, emojis comunes de check y numeración inicial
  limpia = limpia
    .replace(/^[\u2022•·\-*+✅☑✔▪▸►→]+\s*/, "")
    .replace(/^\d+\s*[)\-:]\s+/, "")
    .replace(/^\d+\.\s+(?=[a-zA-ZáéíóúñÁÉÍÓÚÑ])/, "")
    .replace(/\*/g, "")
    .trim();

  const normCheck = normalizarBusqueda(limpia);
  if (esLineaIgnorableCuentita(normCheck)) return null;

  // Extraer precio explícito al final con guion, dos puntos o igual:
  // Ej. "soda - 3.0", "2 Agua Cielo grande - 8.00", "limón : 0.40", "Pañal = 5.0", "Leche (S/ 4.50) = S/ 9.00"
  let precioExplicito = null;
  let precioEsTotalLinea = false;

  // Caso 1: Formato de recibo con "(S/ 4.50) = S/ 9.00"
  limpia = limpia.replace(/\s*=\s*(?:s\/\.?\s*)?\d+(?:[.,]\d+)?\s*$/i, (match) => {
    const mVal = match.match(/(\d+(?:[.,]\d+)?)/);
    if (mVal) {
      precioExplicito = redondearMoneda(parseFloat(mVal[1].replace(",", ".")));
      precioEsTotalLinea = true;
    }
    return "";
  }).trim();

  const mParenPrecio = limpia.match(/\(\s*(?:s\/\.?\s*)(\d+(?:[.,]\d+)?)\s*\)\s*$/i);
  if (mParenPrecio) {
    precioExplicito = redondearMoneda(parseFloat(mParenPrecio[1].replace(",", ".")));
    precioEsTotalLinea = false;
    limpia = limpia.slice(0, mParenPrecio.index).trim();
  }

  // Caso 2: Formato clásico de notas: "producto - 3.0" o "producto : 3.0" o "producto - S/ 3.0"
  if (precioExplicito === null) {
    const mDashPrecio = limpia.match(/^(.+?)\s*[\-–—:]\s*(?:s\/\.?\s*)?(\d+(?:[.,]\d+)?)\s*$/i);
    if (mDashPrecio) {
      const izq = mDashPrecio[1].trim();
      const val = redondearMoneda(parseFloat(mDashPrecio[2].replace(",", ".")));
      if (izq && !Number.isNaN(val) && val >= 0) {
        if (esLineaIgnorableCuentita(normalizarBusqueda(izq))) return null;
        limpia = izq;
        precioExplicito = val;
        precioEsTotalLinea = true;
      }
    }
  }

  if (esLineaIgnorableCuentita(normalizarBusqueda(limpia))) return null;

  // Detectar si pide bebida helada
  let esHelada = false;
  if (/\b(helad[ao]s?|fri[ao]s?)\b/i.test(limpia)) {
    esHelada = true;
    limpia = limpia
      .replace(/\(\s*(?:helad[ao]s?|fri[ao]s?)\s*\)/gi, "")
      .replace(/\b(helad[ao]s?|fri[ao]s?)\b/gi, "")
      .replace(/\s{2,}/g, " ")
      .trim();
  }

  let cantidad = 1;
  let porMonto = null;
  let unidadGranel = "kg";
  let consulta = limpia;
  let m = null;

  // 1. Por monto prefijo: "S/ 2 de arroz", "s/ 3.50 azúcar", "2 soles de papa"
  if ((m = limpia.match(/^(?:s\/\.?\s*)(\d+(?:[.,]\d+)?)\s+(?:de\s+)?(.+)$/i))) {
    porMonto = redondearMoneda(parseFloat(m[1].replace(",", ".")));
    consulta = m[2].trim();
  } else if ((m = limpia.match(/^(\d+(?:[.,]\d+)?)\s+(?:soles?|sol)\s+(?:de\s+)?(.+)$/i))) {
    porMonto = redondearMoneda(parseFloat(m[1].replace(",", ".")));
    consulta = m[2].trim();
  }
  // 2. Por monto sufijo: "arroz S/ 2", "papa 3 soles"
  else if ((m = limpia.match(/^(.+?)\s+(?:s\/\.?\s*(\d+(?:[.,]\d+)?)|(\d+(?:[.,]\d+)?)\s*(?:soles?|sol))$/i))) {
    porMonto = redondearMoneda(parseFloat((m[2] || m[3]).replace(",", ".")));
    consulta = m[1].trim();
  }
  // 3. Fracciones comunes prefijo: "1/2 kg azúcar", "medio kilo de arroz", "1/4 lentejas", "3/4 papa"
  else if (
    (m = limpia.match(
      /^(1\/2|1\/4|3\/4|medio|media|un\s+cuarto|tres\s+cuartos)\s*(?:kg|kilo|kilos)?\s*(?:de\s+)?(.+)$/i
    ))
  ) {
    const frac = normalizarBusqueda(m[1]);
    if (frac === "1/2" || frac === "medio" || frac === "media") cantidad = 0.5;
    else if (frac === "1/4" || frac === "un cuarto") cantidad = 0.25;
    else if (frac === "3/4" || frac === "tres cuartos") cantidad = 0.75;
    unidadGranel = "g";
    consulta = m[2].trim();
  }
  // 4. Gramos prefijo: "500 g azúcar", "250g lentejas", "300 gramos de arroz"
  else if ((m = limpia.match(/^(\d+(?:[.,]\d+)?)\s*(?:g|gr|grs|gramos?)\s+(?:de\s+)?(.+)$/i))) {
    const g = parseFloat(m[1].replace(",", "."));
    cantidad = Number((g / 1000).toFixed(3));
    unidadGranel = "g";
    consulta = m[2].trim();
  }
  // 5. Kg prefijo: "1.5 kg arroz", "2 kilos de papa"
  else if ((m = limpia.match(/^(\d+(?:[.,]\d+)?)\s*(?:kg|kilos?)\s+(?:de\s+)?(.+)$/i))) {
    cantidad = Number(parseFloat(m[1].replace(",", ".")).toFixed(3));
    unidadGranel = cantidad < 1 ? "g" : "kg";
    consulta = m[2].trim();
  }
  // 6. Cantidad genérica prefijo: "2 arroz costeño", "3 x leche gloria", "2 Agua Cielo grande"
  else if (
    (m = limpia.match(
      /^(\d+(?:[.,]\d+)?)\s*(?:x|\*|unid(?:ad(?:es)?)?|und|u\.?|bot(?:ellas?)?|latas?|paq(?:uetes?)?|bolsas?|cajas?)?\s+(?:de\s+)?(.+)$/i
    ))
  ) {
    cantidad = Number(parseFloat(m[1].replace(",", ".")).toFixed(3));
    consulta = m[2].trim();
  }
  // 7. Gramos sufijo: "azúcar 500 g", "lentejas 250g"
  else if ((m = limpia.match(/^(.+?)\s+(\d+(?:[.,]\d+)?)\s*(?:g|gr|grs|gramos?)$/i))) {
    const g = parseFloat(m[2].replace(",", "."));
    cantidad = Number((g / 1000).toFixed(3));
    unidadGranel = "g";
    consulta = m[1].trim();
  }
  // 8. Kg sufijo: "arroz 2 kg", "papa 1.5 kilos"
  else if ((m = limpia.match(/^(.+?)\s+(\d+(?:[.,]\d+)?)\s*(?:kg|kilos?)$/i))) {
    cantidad = Number(parseFloat(m[2].replace(",", ".")).toFixed(3));
    unidadGranel = cantidad < 1 ? "g" : "kg";
    consulta = m[1].trim();
  }
  // 9. Cantidad sufijo con x: "galleta soda x 4", "leche x3"
  else if ((m = limpia.match(/^(.+?)\s*[x\*]\s*(\d+(?:[.,]\d+)?)$/i))) {
    cantidad = Number(parseFloat(m[2].replace(",", ".")).toFixed(3));
    consulta = m[1].trim();
  }

  consulta = consulta.replace(/^de\s+/i, "").trim();
  if (!consulta || consulta.length < 2) return null;
  if (!Number.isFinite(cantidad) || cantidad <= 0) cantidad = 1;

  // Calcular precio unitario si la línea traía "- 8.00" para "2 Agua Cielo" -> S/ 4.00 c/u
  const precioUnitarioExplicito =
    precioExplicito !== null
      ? precioEsTotalLinea && cantidad > 0
        ? redondearMoneda(precioExplicito / cantidad)
        : precioExplicito
      : null;

  const candidatos = buscarCoincidenciasPedido(consulta, precioUnitarioExplicito);
  const mejor = candidatos.length > 0 ? candidatos[0] : null;

  let cantFinal = cantidad;
  let unidadFinal = unidadGranel;
  if (mejor && porMonto !== null && porMonto > 0) {
    const recargo = esHelada ? obtenerRecargoHelada(mejor) : 0;
    const precioRef = Number(mejor.precioVenta || 0) + recargo;
    if (precioRef > 0) {
      cantFinal = Number((porMonto / precioRef).toFixed(3));
      if (esUnidadGranelKg(mejor.unidad) && cantFinal < 1) {
        unidadFinal = "g";
      }
    }
  }

  return {
    id: generarId(),
    incluir: true,
    lineaOriginal: String(lineaRaw || "").trim(),
    consulta,
    candidatos,
    productoIdSeleccionado: mejor ? mejor.id : "",
    cantidad: cantFinal,
    porMonto,
    unidadGranel: unidadFinal,
    esHelada,
    nombreManual: consulta.charAt(0).toUpperCase() + consulta.slice(1),
    precioManual:
      precioUnitarioExplicito !== null
        ? precioUnitarioExplicito
        : porMonto !== null && porMonto > 0
        ? porMonto
        : 0
  };
}

function parsearTextoCuentita(texto) {
  const lineas = String(texto || "").split(/\r?\n/);
  let clienteDet = "";
  const items = [];

  lineas.forEach((raw) => {
    const limpia = raw.trim();
    if (!limpia) return;

    // Detectar encabezado de cliente si viene en las primeras líneas
    if (!clienteDet && items.length === 0) {
      const mCli = limpia.match(/(?:cliente|cuenta de|pedido de)\s*[:\-]?\s*\*?([^*\n(:]+)\*?/i);
      if (mCli) {
        const nom = mCli[1].trim();
        if (nom && !/^compra$/i.test(nom) && nom.length <= 45) {
          clienteDet = nom;
          return;
        }
      }
    }

    const parsed = parsearLineaPedidoCuentita(limpia);
    if (parsed) items.push(parsed);
  });

  return { clienteDet, items };
}

function abrirModalPegarCuentita() {
  if (!elModalPegarCuentita) return;
  itemsPegarCuentita = [];
  clientePegarDetectado = "";
  if (elPegarListaTexto) elPegarListaTexto.value = "";
  if (elPegarListaClienteBanner) elPegarListaClienteBanner.classList.add("hidden");
  if (elPegarListaPreview) {
    elPegarListaPreview.innerHTML = "";
    elPegarListaPreview.classList.add("hidden");
  }
  if (elBtnConfirmarPegarLista) {
    elBtnConfirmarPegarLista.disabled = true;
    elBtnConfirmarPegarLista.textContent = "Agregar a la cuentita";
  }
  elModalPegarCuentita.showModal();
  if (elPegarListaTexto) elPegarListaTexto.focus();
}

function procesarTextoPegarCuentita() {
  const texto = elPegarListaTexto ? elPegarListaTexto.value : "";
  const { clienteDet, items } = parsearTextoCuentita(texto);
  clientePegarDetectado = clienteDet;
  itemsPegarCuentita = items;
  renderizarPreviewPegarCuentita();
}

function calcularSubtotalPegarItem(it) {
  if (it.productoIdSeleccionado) {
    const prod = productos.find((p) => p.id === it.productoIdSeleccionado);
    if (!prod) return 0;
    const usaMayor =
      prod.precioMayor !== null &&
      prod.precioMayor !== undefined &&
      it.cantidad >= (prod.cantidadMayor || 6);
    const base = usaMayor ? prod.precioMayor : prod.precioVenta;
    const rec = it.esHelada ? obtenerRecargoHelada(prod) : 0;
    return redondearMoneda((Number(base || 0) + rec) * Number(it.cantidad || 0));
  }
  return redondearMoneda(Number(it.precioManual || 0) * Number(it.cantidad || 0));
}

function renderizarPreviewPegarCuentita() {
  if (!elPegarListaPreview || !elBtnConfirmarPegarLista) return;

  if (elPegarListaClienteBanner) {
    if (clientePegarDetectado) {
      elPegarListaClienteBanner.innerHTML = `Cliente detectado: <strong>${clientePegarDetectado}</strong> (se asignará si la cuenta no tiene cliente).`;
      elPegarListaClienteBanner.classList.remove("hidden");
    } else {
      elPegarListaClienteBanner.classList.add("hidden");
    }
  }

  if (itemsPegarCuentita.length === 0) {
    elPegarListaPreview.innerHTML = "";
    elPegarListaPreview.classList.add("hidden");
    elBtnConfirmarPegarLista.disabled = true;
    elBtnConfirmarPegarLista.textContent = "Agregar a la cuentita";
    return;
  }

  const activos = itemsPegarCuentita.filter((it) => it.incluir);
  const reconocidos = activos.filter((it) => Boolean(it.productoIdSeleccionado)).length;
  const manuales = activos.length - reconocidos;
  const totalEst = redondearMoneda(
    activos.reduce((acc, it) => acc + calcularSubtotalPegarItem(it), 0)
  );

  elPegarListaPreview.innerHTML = "";

  const head = document.createElement("div");
  head.className = "pegar-preview-head";
  const hLeft = document.createElement("span");
  hLeft.innerHTML = `<strong>${reconocidos}</strong> del catálogo${
    manuales > 0 ? ` · <strong>${manuales}</strong> manual(es)` : ""
  }`;
  const hRight = document.createElement("strong");
  hRight.className = "accent-value";
  hRight.textContent = `Est.: ${formatearPrecio(totalEst)}`;
  head.append(hLeft, hRight);

  const list = document.createElement("div");
  list.className = "pegar-preview-list";

  const catalogoOrdenado = [...productos].sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));

  itemsPegarCuentita.forEach((it) => {
    const prodSel = it.productoIdSeleccionado
      ? productos.find((p) => p.id === it.productoIdSeleccionado)
      : null;
    const esManual = !prodSel;
    const sub = calcularSubtotalPegarItem(it);

    const row = document.createElement("div");
    row.className = `pegar-item-row ${esManual ? "is-manual" : ""} ${
      !it.incluir ? "is-excluded" : ""
    }`.trim();

    // Fila superior: checkbox + texto original + subtotal
    const top = document.createElement("div");
    top.className = "pegar-item-top";

    const chkWrap = document.createElement("label");
    chkWrap.className = "pegar-item-check-wrap";
    const chk = document.createElement("input");
    chk.type = "checkbox";
    chk.checked = it.incluir;
    chk.addEventListener("change", () => {
      it.incluir = chk.checked;
      renderizarPreviewPegarCuentita();
    });
    const origSpan = document.createElement("span");
    origSpan.className = "pegar-item-orig";
    origSpan.textContent = `"${it.lineaOriginal}"`;
    chkWrap.append(chk, origSpan);

    const subEl = document.createElement("strong");
    subEl.className = "price-cell";
    subEl.textContent = formatearPrecio(sub);

    top.append(chkWrap, subEl);

    // Fila de controles: selector producto + cantidad (+ precio manual si no está en catálogo)
    const controls = document.createElement("div");
    controls.className = "pegar-item-controls";

    const sel = document.createElement("select");
    sel.className = "pegar-item-select";

    const optManual = document.createElement("option");
    optManual.value = "";
    optManual.textContent = `+ Manual: "${it.nombreManual}"`;
    sel.appendChild(optManual);

    const usadosIds = new Set();
    if (it.candidatos.length > 0) {
      const grpSug = document.createElement("optgroup");
      grpSug.label = "Coincidencias sugeridas";
      it.candidatos.forEach((p) => {
        usadosIds.add(p.id);
        const o = document.createElement("option");
        o.value = p.id;
        o.textContent = `${p.nombre} (${formatearPrecio(p.precioVenta)}/${p.unidad})`;
        grpSug.appendChild(o);
      });
      sel.appendChild(grpSug);
    }

    const grpTodos = document.createElement("optgroup");
    grpTodos.label = "Todo tu catálogo";
    catalogoOrdenado.forEach((p) => {
      if (usadosIds.has(p.id)) return;
      const o = document.createElement("option");
      o.value = p.id;
      o.textContent = `${p.nombre} (${formatearPrecio(p.precioVenta)}/${p.unidad})`;
      grpTodos.appendChild(o);
    });
    if (grpTodos.children.length > 0) sel.appendChild(grpTodos);

    sel.value = it.productoIdSeleccionado || "";
    sel.addEventListener("change", () => {
      it.productoIdSeleccionado = sel.value;
      const nuevoProd = sel.value ? productos.find((p) => p.id === sel.value) : null;
      if (nuevoProd && it.porMonto !== null && it.porMonto > 0 && nuevoProd.precioVenta > 0) {
        it.cantidad = Number((it.porMonto / nuevoProd.precioVenta).toFixed(3));
        if (esUnidadGranelKg(nuevoProd.unidad) && it.cantidad < 1) {
          it.unidadGranel = "g";
        }
      }
      renderizarPreviewPegarCuentita();
    });

    const inputCant = document.createElement("input");
    inputCant.type = "number";
    inputCant.className = "pegar-item-num";
    inputCant.min = "0.01";
    inputCant.step = "any";
    inputCant.value = formatearCantidad(it.cantidad);
    inputCant.title = prodSel && esUnidadGranelKg(prodSel.unidad) ? "Cantidad en Kg" : "Cantidad";
    inputCant.addEventListener("change", () => {
      const val = parseFloat(inputCant.value);
      if (!Number.isNaN(val) && val > 0) {
        it.cantidad = Number(val.toFixed(3));
        renderizarPreviewPegarCuentita();
      }
    });

    controls.append(sel, inputCant);

    if (esManual) {
      const inputPrecio = document.createElement("input");
      inputPrecio.type = "number";
      inputPrecio.className = "pegar-item-num";
      inputPrecio.min = "0";
      inputPrecio.step = "0.10";
      inputPrecio.placeholder = `${ajustes.moneda} 0.00`;
      inputPrecio.value = it.precioManual > 0 ? it.precioManual.toFixed(2) : "";
      inputPrecio.title = "Precio unitario manual";
      inputPrecio.addEventListener("change", () => {
        const val = parseFloat(inputPrecio.value);
        it.precioManual = !Number.isNaN(val) && val >= 0 ? redondearMoneda(val) : 0;
        renderizarPreviewPegarCuentita();
      });
      controls.appendChild(inputPrecio);
    } else if (prodSel && esUnidadGranelKg(prodSel.unidad) && it.cantidad < 1) {
      const gTag = document.createElement("span");
      gTag.className = "help-text";
      gTag.textContent = `${Math.round(it.cantidad * 1000)} g`;
      controls.appendChild(gTag);
    }

    if (it.esHelada && prodSel) {
      const helTag = document.createElement("span");
      helTag.className = "badge";
      helTag.textContent = "❄ Helada";
      controls.appendChild(helTag);
    }

    row.append(top, controls);
    list.appendChild(row);
  });

  elPegarListaPreview.append(head, list);
  elPegarListaPreview.classList.remove("hidden");

  elBtnConfirmarPegarLista.disabled = activos.length === 0;
  elBtnConfirmarPegarLista.textContent =
    activos.length > 0
      ? `Agregar ${activos.length} ${activos.length === 1 ? "item" : "items"} a la cuentita`
      : "Agregar a la cuentita";
}

function confirmarPegarCuentita() {
  const activos = itemsPegarCuentita.filter((it) => it.incluir);
  if (activos.length === 0) return;

  const c = cuentaActiva();
  if (clientePegarDetectado && !c.cliente.trim()) {
    c.cliente = clientePegarDetectado;
  }

  activos.forEach((it) => {
    const prod = it.productoIdSeleccionado
      ? productos.find((p) => p.id === it.productoIdSeleccionado)
      : null;

    if (prod) {
      const recargoProd = obtenerRecargoHelada(prod);
      const esBebida = esCategoriaBebida(prod.categoria) || recargoProd > 0;
      const esHeladaFinal = Boolean(it.esHelada && esBebida);
      const existente = c.items.find(
        (x) => x.productoId === prod.id && Boolean(x.esHelada) === esHeladaFinal
      );
      if (existente) {
        existente.cantidad = Number((existente.cantidad + it.cantidad).toFixed(3));
        if (esUnidadGranelKg(prod.unidad) && it.unidadGranel === "g") {
          existente.unidadGranel = "g";
        }
      } else {
        c.items.push({
          id: generarId(),
          productoId: prod.id,
          nombre: prod.nombre,
          unidad: prod.unidad || "Unidad",
          precioCosto: Number(prod.precioCosto) || 0,
          precioVenta: Number(prod.precioVenta) || 0,
          precioMayor:
            prod.precioMayor !== null && prod.precioMayor !== undefined
              ? Number(prod.precioMayor)
              : null,
          cantidadMayor: prod.cantidadMayor || 6,
          cantidad: it.cantidad,
          esBebida,
          esHelada: esHeladaFinal,
          recargoHelada:
            recargoProd > 0
              ? recargoProd
              : esBebida
              ? Number(ajustes.recargoHelada ?? DEFAULT_SETTINGS.recargoHelada) || 0.2
              : 0,
          unidadGranel:
            esUnidadGranelKg(prod.unidad) && (it.unidadGranel === "g" || it.cantidad < 1)
              ? "g"
              : "kg"
        });
      }
    } else {
      c.items.push({
        id: generarId(),
        productoId: null,
        nombre: it.nombreManual || it.consulta,
        unidad: "Unidad",
        precioCosto: 0,
        precioVenta: Number(it.precioManual || 0),
        precioMayor: null,
        cantidadMayor: 6,
        cantidad: it.cantidad,
        esBebida: false,
        esHelada: false,
        recargoHelada: 0,
        unidadGranel: "kg"
      });
    }
  });

  guardarCuentas();
  elModalPegarCuentita.close();
  renderizarListaCuenta();
  renderizarCatalogo();
  mostrarToast(
    `${activos.length} ${activos.length === 1 ? "producto agregado" : "productos agregados"} a la cuentita`
  );
}

// --- Modal Editar Venta / Cuenta Pasada (v2.9.0) ---
let itemsEditandoVenta = [];

function convertirHoraAInput(horaStr) {
  const s = String(horaStr || "").trim().toLowerCase();
  if (!s) return "";
  // Formato 24h: "18:30" o "8:05"
  let m = s.match(/^(\d{1,2}):(\d{2})$/);
  if (m) {
    const h = Math.min(23, Math.max(0, parseInt(m[1], 10)));
    const min = Math.min(59, Math.max(0, parseInt(m[2], 10)));
    return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
  }
  // Formato 12h es-PE: "06:30 p. m." / "11:15 a. m."
  m = s.match(/(\d{1,2}):(\d{2})\s*([ap])/);
  if (m) {
    let h = parseInt(m[1], 10);
    const min = parseInt(m[2], 10);
    const esPm = m[3] === "p";
    if (esPm && h < 12) h += 12;
    if (!esPm && h === 12) h = 0;
    return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
  }
  return "";
}

function abrirModalEditarVenta(ventaId) {
  const venta = ventas.find((v) => v.id === ventaId);
  if (!venta || !elModalEditarVenta) return;

  if (elDatalistClientesFiado) {
    elDatalistClientesFiado.innerHTML = "";
    clientes.forEach((cli) => {
      const opt = document.createElement("option");
      opt.value = cli.nombre;
      elDatalistClientesFiado.appendChild(opt);
    });
  }

  elEditarVentaId.value = venta.id;
  elEditarVentaCliente.value = venta.cliente || "";
  elEditarVentaFecha.value = venta.fecha || fechaHoyISO();
  elEditarVentaHora.value = convertirHoraAInput(venta.hora);
  elEditarVentaDescuento.value = Number(venta.descuento || 0) > 0 ? String(venta.descuento) : "";

  const baseItems = Array.isArray(venta.items) ? venta.items : [];
  itemsEditandoVenta =
    baseItems.length > 0
      ? baseItems.map((it) => ({
          id: generarId(),
          productoId: it.productoId || null,
          nombre: String(it.nombre || it.nombreBase || "Producto"),
          cantidad: Number(it.cantidad) > 0 ? Number(it.cantidad) : 1,
          precio: Number(it.precio || 0),
          esHelada: Boolean(it.esHelada),
          stockDescontado: Boolean(it.stockDescontado)
        }))
      : [
          {
            id: generarId(),
            productoId: null,
            nombre: "Cuenta",
            cantidad: 1,
            precio: Number(venta.total || 0),
            esHelada: false,
            stockDescontado: false
          }
        ];

  renderizarItemsEditarVenta(false);
  elModalEditarVenta.showModal();
  elEditarVentaCliente.focus();
}

function actualizarPreviewEditarVenta() {
  if (!elEditarVentaPreview) return;
  const venta = ventas.find((v) => v.id === elEditarVentaId.value);
  const subtotal = redondearMoneda(
    itemsEditandoVenta.reduce(
      (acc, it) => acc + Math.max(0, Number(it.cantidad || 0)) * Math.max(0, Number(it.precio || 0)),
      0
    )
  );
  const desc = Math.max(0, redondearMoneda(parseFloat(elEditarVentaDescuento.value) || 0));
  const total = Math.max(0, redondearMoneda(subtotal - desc));
  const abonado = venta && Array.isArray(venta.abonos)
    ? redondearMoneda(venta.abonos.reduce((acc, a) => acc + Math.max(0, Number(a.monto || 0)), 0))
    : 0;

  if (venta && venta.fueFiado && abonado > 0) {
    const resta = Math.max(0, redondearMoneda(total - abonado));
    elEditarVentaPreview.innerHTML = `Total: <strong>${formatearPrecio(
      total
    )}</strong> · Abonado: <strong class="profit-positive">${formatearPrecio(
      Math.min(total, abonado)
    )}</strong> · Falta: <strong class="${resta > 0 ? "profit-negative" : "profit-positive"}">${formatearPrecio(
      resta
    )}</strong>`;
  } else {
    elEditarVentaPreview.innerHTML = `Total actualizado: <strong>${formatearPrecio(total)}</strong>`;
  }
}

function renderizarItemsEditarVenta(enfocarUltimo = false) {
  if (!elEditarVentaItems) return;
  elEditarVentaItems.innerHTML = "";

  let ultimoInputNombre = null;

  itemsEditandoVenta.forEach((it) => {
    const row = document.createElement("div");
    row.className = "editar-venta-item-row";

    const top = document.createElement("div");
    top.className = "editar-venta-item-top";

    const inputNombre = document.createElement("input");
    inputNombre.type = "text";
    inputNombre.autocomplete = "off";
    inputNombre.value = it.nombre;
    inputNombre.placeholder = "Escribe para buscar producto o poner manual...";
    inputNombre.required = true;
    ultimoInputNombre = inputNombre;

    const btnDel = document.createElement("button");
    btnDel.type = "button";
    btnDel.className = "btn-icon delete";
    btnDel.innerHTML = SVG_TRASH;
    btnDel.title = "Quitar este item";
    btnDel.addEventListener("click", () => {
      if (itemsEditandoVenta.length <= 1) {
        mostrarToast("La cuenta debe tener al menos 1 item");
        return;
      }
      itemsEditandoVenta = itemsEditandoVenta.filter((x) => x.id !== it.id);
      renderizarItemsEditarVenta(false);
    });

    top.append(inputNombre, btnDel);

    const sugBox = document.createElement("div");
    sugBox.className = "edit-item-sug-list hidden";

    const bottom = document.createElement("div");
    bottom.className = "editar-venta-item-bottom";

    const nums = document.createElement("div");
    nums.className = "editar-venta-item-nums";

    const lblCant = document.createElement("span");
    lblCant.className = "help-text";
    lblCant.textContent = "Cant:";
    const inputCant = document.createElement("input");
    inputCant.type = "number";
    inputCant.className = "pegar-item-num";
    inputCant.min = "0.001";
    inputCant.step = "any";
    inputCant.value = formatearCantidad(it.cantidad);

    const lblPrecio = document.createElement("span");
    lblPrecio.className = "help-text";
    lblPrecio.textContent = `${ajustes.moneda}:`;
    const inputPrecio = document.createElement("input");
    inputPrecio.type = "number";
    inputPrecio.className = "pegar-item-num";
    inputPrecio.min = "0";
    inputPrecio.step = "any";
    inputPrecio.value = Number(it.precio || 0).toFixed(2);

    const subEl = document.createElement("strong");
    subEl.className = "price-cell";
    subEl.textContent = formatearPrecio(Number(it.cantidad || 0) * Number(it.precio || 0));

    const actualizarFila = () => {
      const cVal = parseFloat(inputCant.value);
      const pVal = parseFloat(inputPrecio.value);
      it.cantidad = !Number.isNaN(cVal) && cVal > 0 ? Number(cVal.toFixed(3)) : 0;
      it.precio = !Number.isNaN(pVal) && pVal >= 0 ? redondearMoneda(pVal) : 0;
      subEl.textContent = formatearPrecio(it.cantidad * it.precio);
      actualizarPreviewEditarVenta();
    };
    inputCant.addEventListener("input", actualizarFila);
    inputPrecio.addEventListener("input", actualizarFila);

    const renderSugerenciasFila = () => {
      const q = normalizarBusqueda(inputNombre.value);
      if (!q) {
        sugBox.innerHTML = "";
        sugBox.classList.add("hidden");
        return;
      }
      const matches = productos
        .filter((p) => {
          const nom = normalizarBusqueda(p.nombre);
          const cod = normalizarBusqueda(p.codigo || "");
          return nom.includes(q) || (cod && cod.includes(q));
        })
        .sort((a, b) => {
          const na = normalizarBusqueda(a.nombre);
          const nb = normalizarBusqueda(b.nombre);
          const sa = na.startsWith(q) ? 0 : 1;
          const sb = nb.startsWith(q) ? 0 : 1;
          if (sa !== sb) return sa - sb;
          return a.nombre.localeCompare(b.nombre, "es");
        })
        .slice(0, 6);

      // Si ya coincide exactamente con un producto único, ocultar sugerencias
      if (matches.length === 0 || (matches.length === 1 && normalizarBusqueda(matches[0].nombre) === q)) {
        sugBox.innerHTML = "";
        sugBox.classList.add("hidden");
        return;
      }

      sugBox.innerHTML = "";
      matches.forEach((p) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "edit-item-sug-btn";
        b.innerHTML = `<span class="edit-item-sug-name">${p.nombre}</span><span class="edit-item-sug-price">${formatearPrecio(p.precioVenta)}</span>`;
        b.addEventListener("mousedown", (e) => e.preventDefault());
        b.addEventListener("click", () => {
          it.productoId = p.id;
          it.nombre = p.nombre;
          it.precio = Number(p.precioVenta || 0);
          inputNombre.value = p.nombre;
          inputPrecio.value = it.precio.toFixed(2);
          sugBox.innerHTML = "";
          sugBox.classList.add("hidden");
          actualizarFila();
        });
        sugBox.appendChild(b);
      });
      sugBox.classList.remove("hidden");
    };

    inputNombre.addEventListener("input", () => {
      it.nombre = inputNombre.value;
      renderSugerenciasFila();
    });
    inputNombre.addEventListener("focus", renderSugerenciasFila);
    inputNombre.addEventListener("blur", () => {
      setTimeout(() => {
        sugBox.classList.add("hidden");
      }, 150);
    });

    nums.append(lblCant, inputCant, lblPrecio, inputPrecio);
    bottom.append(nums, subEl);
    row.append(top, sugBox, bottom);
    elEditarVentaItems.appendChild(row);
  });

  actualizarPreviewEditarVenta();

  if (enfocarUltimo && ultimoInputNombre) {
    elEditarVentaItems.scrollTop = elEditarVentaItems.scrollHeight;
    ultimoInputNombre.focus();
  }
}

function guardarEdicionVenta(event) {
  event.preventDefault();
  const venta = ventas.find((v) => v.id === elEditarVentaId.value);
  if (!venta) return;

  const cliente = elEditarVentaCliente.value.trim() || "Cliente";
  const fecha = elEditarVentaFecha.value || venta.fecha || fechaHoyISO();
  const horaVal = elEditarVentaHora.value.trim();
  const hora = /^\d{2}:\d{2}$/.test(horaVal) ? formatearHora12h(horaVal) : venta.hora || "Anterior";

  const itemsLimpios = itemsEditandoVenta
    .map((it) => ({
      productoId: it.productoId || null,
      nombreBase: String(it.nombre || "").trim() || "Producto",
      nombre: String(it.nombre || "").trim() || "Producto",
      cantidad: Number(it.cantidad) > 0 ? Number(it.cantidad) : 1,
      precio: redondearMoneda(Math.max(0, Number(it.precio || 0))),
      subtotal: redondearMoneda(
        (Number(it.cantidad) > 0 ? Number(it.cantidad) : 1) * Math.max(0, Number(it.precio || 0))
      ),
      esHelada: Boolean(it.esHelada),
      stockDescontado: Boolean(it.stockDescontado)
    }))
    .filter((it) => it.nombre);

  if (itemsLimpios.length === 0) {
    mostrarToast("Agrega al menos 1 producto a la cuenta");
    return;
  }

  const subtotal = redondearMoneda(itemsLimpios.reduce((acc, it) => acc + it.subtotal, 0));
  const descuento = Math.max(0, redondearMoneda(parseFloat(elEditarVentaDescuento.value) || 0));
  const total = Math.max(0, redondearMoneda(subtotal - descuento));

  venta.cliente = cliente;
  venta.fecha = fecha;
  venta.hora = hora;
  venta.items = itemsLimpios;
  venta.subtotal = subtotal;
  venta.descuento = descuento;
  venta.total = total;

  // Recalcular estado de fiado según abonos registrados si fue fiado
  if (venta.fueFiado) {
    const abonos = Array.isArray(venta.abonos) ? venta.abonos : [];
    const sumaAbonos = redondearMoneda(
      abonos.reduce((acc, a) => acc + Math.max(0, Number(a.monto || 0)), 0)
    );
    if (abonos.length > 0) {
      if (total - sumaAbonos <= 0.005) {
        venta.pagado = true;
        venta.metodoPago = abonos[abonos.length - 1].metodo || "Efectivo";
        venta.fechaPago = venta.fechaPago || fechaHoyISO();
      } else {
        venta.pagado = false;
        venta.metodoPago = "Fiado";
        venta.fechaPago = "";
      }
    }
  }

  registrarClienteSiNoExiste(cliente);
  ventas.sort((a, b) => String(b.fecha || "").localeCompare(String(a.fecha || "")));
  guardarVentas();

  elModalEditarVenta.close();
  renderizarResumen();
  renderizarSugerenciasClientes();
  if (ventaDetalleActualId === venta.id && elModalDetalleVenta && elModalDetalleVenta.open) {
    abrirModalDetalleVenta(venta.id);
  }
  if (clienteDetalleActualId && elModalClientes && elModalClientes.open) {
    abrirDetalleCliente(clienteDetalleActualId);
  }
  mostrarToast(`Cuenta de ${cliente} actualizada (${formatearPrecio(total)})`);
}

// --- Vista Resumen (Período + Anular venta + Fiados + Inventario + Vencimientos + Reposición + Margen) ---
function etiquetaPeriodoResumen(periodo) {
  switch (periodo) {
    case "ayer":
      return { corto: "ayer", titulo: "Ventas de ayer" };
    case "7dias":
      return { corto: "7 días", titulo: "Ventas (últimos 7 días)" };
    case "mes":
      return { corto: "este mes", titulo: "Ventas de este mes" };
    case "todo":
      return { corto: "total", titulo: "Todas las ventas" };
    case "hoy":
    default:
      return { corto: "hoy", titulo: "Ventas de hoy" };
  }
}

function obtenerVentasPorPeriodo(periodo = periodoResumen) {
  const hoy = fechaHoyISO();
  if (periodo === "hoy") {
    return ventas.filter((v) => v.fecha === hoy);
  }
  if (periodo === "ayer") {
    const ayer = fechaHaceDiasISO(1);
    return ventas.filter((v) => v.fecha === ayer);
  }
  if (periodo === "7dias") {
    const desde = fechaHaceDiasISO(6);
    return ventas.filter((v) => v.fecha >= desde && v.fecha <= hoy);
  }
  if (periodo === "mes") {
    const prefijoMes = hoy.slice(0, 7);
    return ventas.filter((v) => String(v.fecha || "").startsWith(prefijoMes));
  }
  return [...ventas];
}

function esVentaFiadoPendiente(v) {
  return v.metodoPago === "Fiado" && v.pagado !== true;
}

function renderizarResumen() {
  const ventasPeriodo = obtenerVentasPorPeriodo(periodoResumen);
  const etq = etiquetaPeriodoResumen(periodoResumen);

  elResumenPeriodoBtns.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.period === periodoResumen);
  });

  if (elResLabelVendido) elResLabelVendido.textContent = `Vendido (${etq.corto})`;
  if (elResLabelGanancia) elResLabelGanancia.textContent = `Ganancia (${etq.corto})`;
  if (elResLabelVentas) elResLabelVentas.textContent = `Ventas (${etq.corto})`;
  if (elResTituloVentas) elResTituloVentas.textContent = etq.titulo;

  const totalVendido = ventasPeriodo.reduce((acc, v) => acc + Number(v.total || 0), 0);
  const totalGanancia = ventasPeriodo.reduce((acc, v) => acc + Number(v.ganancia || 0), 0);
  const paraReponer = productos
    .filter(esStockBajo)
    .sort((a, b) => (a.stock ?? 0) - (b.stock ?? 0));

  elResVendidoHoy.textContent = formatearPrecio(totalVendido);
  elResGananciaHoy.textContent = formatearPrecio(totalGanancia);
  elResVentasCount.textContent = String(ventasPeriodo.length);
  elResStockBajo.textContent = String(paraReponer.length);
  elResStockBajo.className = paraReponer.length > 0 ? "profit-negative" : "profit-positive";

  // Desglose por método de pago del período (incluyendo pagos mixtos y abonos de fiados)
  elResumenMetodosHoy.innerHTML = "";
  const totalesMetodo = { Efectivo: 0, Yape: 0, Plin: 0, Fiado: 0 };
  ventasPeriodo.forEach((v) => {
    const dist = calcularDistribucionMetodosVenta(v);
    ["Efectivo", "Yape", "Plin", "Fiado"].forEach((m) => {
      totalesMetodo[m] = redondearMoneda(totalesMetodo[m] + (dist[m] || 0));
    });
  });
  ["Efectivo", "Yape", "Plin", "Fiado"].forEach((metodo) => {
    const suma = totalesMetodo[metodo] || 0;
    if (suma > 0) {
      const pill = document.createElement("span");
      pill.className = "method-pill";
      pill.textContent = `${metodo}: ${formatearPrecio(suma)}`;
      elResumenMetodosHoy.appendChild(pill);
    }
  });

  // Lista de ventas del período (tocable para ver detalle + botón Anular que devuelve stock)
  elResumenVentasLista.innerHTML = "";
  if (ventasPeriodo.length === 0) {
    elResumenVentasLista.innerHTML = `<p class="help-text">No hay ventas registradas para <strong>${etq.corto}</strong>. Arma una cuenta en <strong>Lista</strong> y toca <strong>Cobrar y guardar venta</strong>.</p>`;
  } else {
    const mostrarFecha = periodoResumen !== "hoy" && periodoResumen !== "ayer";
    ventasPeriodo.forEach((v) => {
      const row = document.createElement("div");
      row.className = "sale-item is-clickable";
      row.title = "Toca para ver el detalle de esta venta";
      row.addEventListener("click", (e) => {
        if (e.target.closest("button")) return;
        abrirModalDetalleVenta(v.id);
      });
      const cantItems = Array.isArray(v.items) ? v.items.length : 0;
      const esPend = esVentaFiadoPendiente(v);
      const abonado = totalAbonadoVenta(v);
      const saldo = saldoPendienteVenta(v);

      const left = document.createElement("div");
      const titleEl = document.createElement("strong");
      titleEl.textContent = v.cliente || "Cliente";
      const metaEl = document.createElement("div");
      metaEl.className = "help-text";
      const fechaParte = mostrarFecha ? `${formatearFechaCorta(v.fecha)} · ` : "";
      let notaFiado = "";
      if (esPend && abonado > 0) {
        notaFiado = ` (abonó ${formatearPrecio(abonado)}, falta ${formatearPrecio(saldo)})`;
      } else if (v.fueFiado && v.pagado) {
        const cantAbonos = Array.isArray(v.abonos) ? v.abonos.length : 0;
        notaFiado = cantAbonos > 1 ? ` (fiado pagado en ${cantAbonos} abonos)` : ` (fiado pagado)`;
      }
      const metodoEtq = formatearResumenPagosVenta(v, formatearPrecio);
      metaEl.textContent = `${fechaParte}${v.hora} · ${metodoEtq}${notaFiado} · ${cantItems} ${
        cantItems === 1 ? "item" : "items"
      }`;
      const hintEl = document.createElement("div");
      hintEl.className = "sale-detail-hint";
      hintEl.textContent = "Ver detalle →";
      left.append(titleEl, metaEl, hintEl);

      const right = document.createElement("div");
      right.className = "sale-item-right";
      const totalEl = document.createElement("strong");
      totalEl.className = "price-cell";
      totalEl.textContent = formatearPrecio(v.total);

      const btnAnular = document.createElement("button");
      btnAnular.type = "button";
      btnAnular.className = "btn-icon delete";
      btnAnular.innerHTML = SVG_UNDO;
      btnAnular.title = "Anular venta y devolver stock";
      btnAnular.addEventListener("click", (e) => {
        e.stopPropagation();
        anularVenta(v.id);
      });

      right.append(totalEl, btnAnular);
      row.append(left, right);
      elResumenVentasLista.appendChild(row);
    });
  }

  // Fiados pendientes (todas las fechas)
  const fiadosPendientes = ventas.filter(esVentaFiadoPendiente);
  const totalFiados = redondearMoneda(
    fiadosPendientes.reduce((acc, v) => acc + saldoPendienteVenta(v), 0)
  );
  if (elResumenFiadosTotal) {
    elResumenFiadosTotal.textContent = formatearPrecio(totalFiados);
    elResumenFiadosTotal.className = totalFiados > 0 ? "profit-negative" : "profit-positive";
  }
  actualizarBadgeClientes();
  if (vistaActual === "clientes") renderizarSeccionClientes();
  if (elResumenFiadosLista) {
    elResumenFiadosLista.innerHTML = "";
    if (fiadosPendientes.length === 0) {
      elResumenFiadosLista.innerHTML =
        '<div class="import-preview">No tienes cuentas fiadas pendientes de cobro.</div>';
    } else {
      fiadosPendientes.forEach((v) => {
        const abonado = totalAbonadoVenta(v);
        const saldo = saldoPendienteVenta(v);

        const row = document.createElement("div");
        row.className = "sale-item fiado-item is-clickable";
        row.title = "Toca para ver qué productos llevó";
        row.addEventListener("click", (e) => {
          if (e.target.closest("button, input, select, .fiado-pay-picker")) return;
          abrirModalDetalleVenta(v.id);
        });

        const top = document.createElement("div");
        top.className = "fiado-top";

        const left = document.createElement("div");
        const cli = document.createElement("strong");
        cli.textContent = v.cliente || "Cliente sin nombre";
        const sub = document.createElement("div");
        sub.className = "help-text";
        const cantItems = Array.isArray(v.items) ? v.items.length : 0;
        const abonoTxt =
          abonado > 0
            ? ` · Abonó ${formatearPrecio(abonado)} de ${formatearPrecio(v.total)}`
            : "";
        sub.textContent = `${formatearFechaCorta(v.fecha)} · ${v.hora} · ${cantItems} ${
          cantItems === 1 ? "item" : "items"
        }${abonoTxt}`;
        const hintEl = document.createElement("div");
        hintEl.className = "sale-detail-hint";
        hintEl.textContent = "Ver detalle de lo que llevó →";
        left.append(cli, sub, hintEl);

        const right = document.createElement("div");
        right.className = "fiado-actions";

        const montoStack = document.createElement("div");
        montoStack.className = "fiado-saldo-stack";
        const montoEl = document.createElement("strong");
        montoEl.className = "profit-negative";
        montoEl.textContent = formatearPrecio(saldo);
        montoStack.appendChild(montoEl);
        if (abonado > 0) {
          const montoSub = document.createElement("span");
          montoSub.className = "fiado-saldo-sub";
          montoSub.textContent = `de ${formatearPrecio(v.total)}`;
          montoStack.appendChild(montoSub);
        }

        const btnWa = document.createElement("button");
        btnWa.type = "button";
        btnWa.className = "btn-icon";
        btnWa.innerHTML = SVG_MSG;
        btnWa.title = "Enviar recordatorio por WhatsApp";
        btnWa.addEventListener("click", (e) => {
          e.stopPropagation();
          recordarFiadoWhatsApp(v);
        });

        const btnPagar = document.createElement("button");
        btnPagar.type = "button";
        btnPagar.className = "btn btn-sm btn-primary";
        btnPagar.textContent = fiadoPickerAbiertoId === v.id ? "Cerrar" : "Abonar / Cobrar";
        btnPagar.addEventListener("click", (e) => {
          e.stopPropagation();
          fiadoPickerAbiertoId = fiadoPickerAbiertoId === v.id ? null : v.id;
          renderizarResumen();
        });

        right.append(montoStack, btnWa, btnPagar);
        top.append(left, right);
        row.appendChild(top);

        if (fiadoPickerAbiertoId === v.id) {
          const picker = document.createElement("div");
          picker.className = "fiado-pay-picker";

          // Sección 1: Abono parcial
          const secAbono = document.createElement("div");
          secAbono.className = "fiado-pay-section";
          const lblAbono = document.createElement("span");
          lblAbono.className = "help-text";
          lblAbono.innerHTML = "<strong>Abonar una parte:</strong>";
          const abonoRow = document.createElement("div");
          abonoRow.className = "fiado-abono-row";

          const inputMonto = document.createElement("input");
          inputMonto.type = "number";
          inputMonto.className = "fiado-abono-input";
          inputMonto.min = "0.01";
          inputMonto.max = String(saldo);
          inputMonto.step = "0.10";
          inputMonto.placeholder = `Monto (máx. ${saldo.toFixed(2)})`;
          inputMonto.addEventListener("click", (e) => e.stopPropagation());
          abonoRow.appendChild(inputMonto);

          ["Efectivo", "Yape", "Plin"].forEach((metodo) => {
            const b = document.createElement("button");
            b.type = "button";
            b.className = "btn btn-sm btn-secondary";
            b.textContent = metodo;
            b.addEventListener("click", (e) => {
              e.stopPropagation();
              const monto = parseFloat(inputMonto.value);
              if (Number.isNaN(monto) || monto <= 0) {
                mostrarToast("Escribe cuánto está abonando");
                inputMonto.focus();
                return;
              }
              registrarAbonoFiado(v.id, monto, metodo);
            });
            abonoRow.appendChild(b);
          });
          secAbono.append(lblAbono, abonoRow);

          // Sección 2: Cancelar completo
          const secFull = document.createElement("div");
          secFull.className = "fiado-pay-section fiado-pay-section-sep";
          const lblFull = document.createElement("span");
          lblFull.className = "help-text";
          lblFull.innerHTML = `<strong>O cancelar completo (${formatearPrecio(saldo)}):</strong>`;
          const fullRow = document.createElement("div");
          fullRow.className = "fiado-actions";

          ["Efectivo", "Yape", "Plin"].forEach((metodo) => {
            const b = document.createElement("button");
            b.type = "button";
            b.className = "btn btn-sm btn-primary";
            b.textContent = metodo;
            b.addEventListener("click", (e) => {
              e.stopPropagation();
              marcarFiadoPagado(v.id, metodo);
            });
            fullRow.appendChild(b);
          });
          secFull.append(lblFull, fullRow);

          picker.append(secAbono, secFull);
          row.appendChild(picker);
        }

        elResumenFiadosLista.appendChild(row);
      });
    }
  }

  // Productos más vendidos del período (funciona con o sin stock)
  if (elResTituloTop) {
    elResTituloTop.textContent = `Más vendidos (${etq.corto})`;
  }
  elTopSortBtns.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.topSort === ordenMasVendidos);
  });
  if (elResumenMasVendidos) {
    const mapaTop = new Map();
    ventasPeriodo.forEach((v) => {
      (v.items || []).forEach((it) => {
        const nombreLimpio = String(it.nombreBase || it.nombre || "")
          .replace(/\s*\(Helada\)\s*$/i, "")
          .trim();
        if (!nombreLimpio) return;
        const clave = normalizarBusqueda(nombreLimpio);
        const cant = Number(it.cantidad) || 0;
        const monto = Number(it.subtotal ?? Number(it.precio || 0) * cant) || 0;
        const esHelada = Boolean(it.esHelada || /\(Helada\)\s*$/i.test(String(it.nombre || "")));

        const prev = mapaTop.get(clave) || {
          nombre: nombreLimpio,
          unidades: 0,
          heladas: 0,
          monto: 0
        };
        prev.unidades = Number((prev.unidades + cant).toFixed(3));
        if (esHelada) prev.heladas = Number((prev.heladas + cant).toFixed(3));
        prev.monto += monto;
        mapaTop.set(clave, prev);
      });
    });

    const ranking = [...mapaTop.values()]
      .sort((a, b) =>
        ordenMasVendidos === "monto"
          ? b.monto - a.monto || b.unidades - a.unidades
          : b.unidades - a.unidades || b.monto - a.monto
      )
      .slice(0, 8);

    elResumenMasVendidos.innerHTML = "";
    if (ranking.length === 0) {
      elResumenMasVendidos.innerHTML = `<p class="help-text">Aún no hay productos vendidos en <strong>${etq.corto}</strong>. Al cobrar en <strong>Lista</strong> verás aquí tu ranking de rotación.</p>`;
    } else {
      const maxVal = Math.max(
        ...ranking.map((r) => (ordenMasVendidos === "monto" ? r.monto : r.unidades)),
        1
      );
      ranking.forEach((item, idx) => {
        const val = ordenMasVendidos === "monto" ? item.monto : item.unidades;
        const pct = Math.max(8, Math.round((val / maxVal) * 100));
        const row = document.createElement("div");
        row.className = "bar-row";

        const header = document.createElement("div");
        header.className = "bar-header";

        const left = document.createElement("span");
        left.className = "top-rank-name";
        const num = document.createElement("span");
        num.className = "top-rank-num";
        num.textContent = String(idx + 1);
        const strong = document.createElement("strong");
        strong.textContent = item.nombre;
        left.append(num, strong);

        const right = document.createElement("span");
        right.className = "help-text";
        const notaHelada =
          item.heladas > 0 ? ` (${formatearCantidad(item.heladas)} hel.)` : "";
        right.textContent = `${formatearCantidad(item.unidades)} unid.${notaHelada} · ${formatearPrecio(
          item.monto
        )}`;

        header.append(left, right);

        const track = document.createElement("div");
        track.className = "bar-track";
        const fill = document.createElement("div");
        fill.className = "bar-fill";
        fill.style.width = `${pct}%`;
        track.appendChild(fill);

        row.append(header, track);
        elResumenMasVendidos.appendChild(row);
      });
    }
  }

  // Valor total del inventario (capital invertido vs valor venta)
  const conStock = productos.filter((p) => p.stock !== null && p.stock > 0);
  const capitalCosto = conStock.reduce((acc, p) => acc + p.precioCosto * p.stock, 0);
  const valorVentaInv = conStock.reduce((acc, p) => acc + p.precioVenta * p.stock, 0);
  const gananciaInv = valorVentaInv - capitalCosto;
  const unidadesInv = conStock.reduce((acc, p) => acc + p.stock, 0);
  const sinStockCount = productos.length - conStock.length;

  if (elResInvConteo) {
    elResInvConteo.textContent = `${conStock.length} de ${productos.length} con stock`;
  }
  if (elResInvCosto) elResInvCosto.textContent = formatearPrecio(capitalCosto);
  if (elResInvVenta) elResInvVenta.textContent = formatearPrecio(valorVentaInv);
  if (elResInvGanancia) {
    elResInvGanancia.textContent = formatearPrecio(gananciaInv);
    elResInvGanancia.className = gananciaInv >= 0 ? "profit-positive" : "profit-negative";
  }
  if (elResInvNota) {
    elResInvNota.textContent =
      conStock.length > 0
        ? `Total: ${formatearCantidad(unidadesInv)} unidades registradas.${
            sinStockCount > 0 ? ` (${sinStockCount} producto(s) sin stock asignado)` : ""
          }`
        : "Registra el stock actual de tus productos para ver cuánto capital tienes invertido en tienda.";
  }

  // Control de vencimientos (vencidos o próximos 15 días)
  const porVencer = productos
    .map((p) => ({ p, info: estadoVencimiento(p) }))
    .filter(({ info }) => info.estado === "vencido" || info.estado === "por_vencer")
    .sort((a, b) => a.info.dias - b.info.dias);

  if (elResVencBadge) {
    elResVencBadge.textContent = `${porVencer.length} ${
      porVencer.length === 1 ? "alerta" : "alertas"
    }`;
  }
  if (elResumenVencimientos) {
    elResumenVencimientos.innerHTML = "";
    if (porVencer.length === 0) {
      elResumenVencimientos.innerHTML =
        '<div class="import-preview">No tienes productos vencidos ni por vencer en los próximos 15 días.</div>';
    } else {
      porVencer.forEach(({ p, info }) => {
        const div = document.createElement("div");
        div.className = `alert-item ${info.estado === "vencido" || info.dias === 0 ? "is-loss" : ""}`;
        div.style.cursor = "pointer";
        div.title = "Toca para editar fecha de vencimiento";
        div.addEventListener("click", () => abrirModalEditar(p));

        const left = document.createElement("div");
        const strong = document.createElement("strong");
        strong.textContent = p.nombre;
        const sub = document.createElement("div");
        sub.className = "help-text";
        const stockTxt = p.stock !== null ? ` · Stock: ${formatearCantidad(p.stock)}` : "";
        sub.textContent = `${p.categoria} · Vence: ${formatearFechaCorta(info.fecha)}${stockTxt}`;
        left.append(strong, sub);

        const badgeWrap = document.createElement("div");
        badgeWrap.innerHTML = obtenerBadgeVencimientoHTML(p);
        div.append(left, badgeWrap);
        elResumenVencimientos.appendChild(div);
      });
    }
  }

  // Lista de reposición agrupada por proveedor (stock bajo / agotado)
  elResumenReposicion.innerHTML = "";
  if (paraReponer.length === 0) {
    elResumenReposicion.innerHTML =
      '<div class="import-preview">No tienes productos con stock bajo o agotado.</div>';
  } else {
    const grupos = agruparReposicionPorProveedor(paraReponer);
    grupos.forEach((grupo) => {
      const box = document.createElement("div");
      box.className = "restock-group";

      const head = document.createElement("div");
      head.className = "restock-group-head";

      const titulo = document.createElement("span");
      titulo.className = "restock-group-title";
      titulo.textContent = `${grupo.proveedor} (${grupo.items.length})`;

      const btnWa = document.createElement("button");
      btnWa.type = "button";
      btnWa.className = "btn btn-whatsapp btn-sm";
      btnWa.innerHTML = `${SVG_MSG} Pedir`;
      btnWa.title = `Enviar pedido por WhatsApp para ${grupo.proveedor}`;
      btnWa.addEventListener("click", (e) => {
        e.stopPropagation();
        const texto = construirTextoPedidoProveedor(
          ajustes.nombreTienda,
          grupo.proveedor,
          grupo.items,
          formatearCantidad
        );
        window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, "_blank", "noopener");
      });

      head.append(titulo, btnWa);
      box.appendChild(head);

      grupo.items.forEach((p) => {
        const div = document.createElement("div");
        div.className = `alert-item ${p.stock <= 0 ? "is-loss" : ""}`;
        div.style.cursor = "pointer";
        div.title = "Toca para restockear rápido";
        div.addEventListener("click", () => abrirModalRapido(p));
        div.innerHTML = `
          <div>
            <strong>${p.nombre}</strong>
            <div class="help-text">${p.categoria} · Mínimo: ${p.stockMinimo} ${p.unidad}</div>
          </div>
          ${obtenerBadgeStockHTML(p)}
        `;
        box.appendChild(div);
      });

      elResumenReposicion.appendChild(box);
    });
  }

  // Categorías
  const categorias = obtenerCategoriasUnicas();
  const total = productos.length;
  elResumenCategoriasLista.innerHTML = "";
  if (total === 0) {
    elResumenCategoriasLista.innerHTML = '<p class="help-text">Aún no hay productos registrados.</p>';
  } else {
    const conteo = categorias
      .map((cat) => ({
        cat,
        cantidad: productos.filter((p) => p.categoria === cat).length
      }))
      .sort((a, b) => b.cantidad - a.cantidad);

    conteo.forEach(({ cat, cantidad }) => {
      const pct = Math.round((cantidad / total) * 100);
      const row = document.createElement("div");
      row.className = "bar-row";
      row.innerHTML = `
        <div class="bar-header">
          <strong>${cat}</strong>
          <span class="help-text">${cantidad} prod. (${pct}%)</span>
        </div>
        <div class="bar-track">
          <div class="bar-fill" style="width: ${pct}%"></div>
        </div>
      `;
      elResumenCategoriasLista.appendChild(row);
    });
  }

  // Alertas de margen
  const umbral = ajustes.margenAlerta;
  const alertas = productos
    .map((p) => ({ p, ...calcularGanancia(p) }))
    .filter(({ ganancia, porcentaje }) => ganancia <= 0 || (porcentaje !== null && porcentaje < umbral))
    .sort((a, b) => (a.porcentaje ?? -999) - (b.porcentaje ?? -999));

  elResumenAlertas.innerHTML = "";
  if (alertas.length === 0) {
    elResumenAlertas.innerHTML = `<div class="import-preview">Todos tus productos tienen un margen saludable (${umbral}% o más).</div>`;
  } else {
    alertas.forEach(({ p, ganancia, porcentaje }) => {
      const div = document.createElement("div");
      div.className = `alert-item ${ganancia <= 0 ? "is-loss" : ""}`;
      const margenTxt = porcentaje !== null ? `${porcentaje.toFixed(0)}%` : "0%";
      div.innerHTML = `
        <div>
          <strong>${p.nombre}</strong>
          <div class="help-text">Costo ${formatearPrecio(p.precioCosto)} → Venta ${formatearPrecio(p.precioVenta)}</div>
        </div>
        <strong class="${ganancia <= 0 ? "profit-negative" : "profit-neutral"}">${margenTxt}</strong>
      `;
      elResumenAlertas.appendChild(div);
    });
  }

  renderizarCajaDiaria();
}

// --- Caja diaria, gastos y cierre (v3.0.0) ---
function renderizarCajaDiaria() {
  if (!elCajaEfectivoEsperado) return;
  if (!fechaCajaActual || !/^\d{4}-\d{2}-\d{2}$/.test(fechaCajaActual)) {
    fechaCajaActual = fechaHoyISO();
  }
  if (elCajaFechaInput && elCajaFechaInput.value !== fechaCajaActual) {
    elCajaFechaInput.value = fechaCajaActual;
  }

  const arqueo = calcularArqueoDia(fechaCajaActual, ventas, estadoCaja);

  if (elCajaMontoInicial) {
    elCajaMontoInicial.value = arqueo.efectivoInicial > 0 ? String(arqueo.efectivoInicial) : "";
  }
  elCajaEfectivoEsperado.textContent = formatearPrecio(arqueo.efectivoEsperado);
  if (elCajaGastosTotal) {
    elCajaGastosTotal.textContent = formatearPrecio(arqueo.totalGastos);
  }
  if (elCajaGananciaNeta) {
    elCajaGananciaNeta.textContent = formatearPrecio(arqueo.gananciaNeta);
    elCajaGananciaNeta.className =
      arqueo.gananciaNeta >= 0 ? "profit-positive" : "profit-negative";
  }
  if (elCajaDesgloseMini) {
    const partes = [
      `Efectivo: +${formatearPrecio(arqueo.ingresos.Efectivo)}`,
      `Yape: +${formatearPrecio(arqueo.ingresos.Yape)}`,
      `Plin: +${formatearPrecio(arqueo.ingresos.Plin)}`
    ];
    if (arqueo.gastosEfectivo > 0) {
      partes.push(`Salidas efec.: -${formatearPrecio(arqueo.gastosEfectivo)}`);
    }
    elCajaDesgloseMini.textContent = partes.join(" · ");
  }

  if (elCajaGastosLista) {
    elCajaGastosLista.innerHTML = "";
    if (arqueo.gastosDia.length === 0) {
      elCajaGastosLista.innerHTML =
        '<p class="help-text">Sin gastos registrados en esta fecha.</p>';
    } else {
      arqueo.gastosDia.forEach((g) => {
        const row = document.createElement("div");
        row.className = "sale-item";
        const left = document.createElement("div");
        const title = document.createElement("strong");
        title.textContent = g.concepto;
        const meta = document.createElement("div");
        meta.className = "help-text";
        meta.textContent = `${g.hora ? `${g.hora} · ` : ""}${g.categoria} · ${g.metodo}`;
        left.append(title, meta);

        const right = document.createElement("div");
        right.className = "sale-item-right";
        const montoEl = document.createElement("strong");
        montoEl.className = "profit-negative";
        montoEl.textContent = `-${formatearPrecio(g.monto)}`;
        const btnDel = document.createElement("button");
        btnDel.type = "button";
        btnDel.className = "btn-icon delete";
        btnDel.innerHTML = SVG_TRASH;
        btnDel.title = "Eliminar gasto";
        btnDel.addEventListener("click", () => eliminarGastoCaja(g.id));
        right.append(montoEl, btnDel);

        row.append(left, right);
        elCajaGastosLista.appendChild(row);
      });
    }
  }

  if (elCajaMontoContado) {
    elCajaMontoContado.value =
      arqueo.montoContado !== null && arqueo.montoContado !== undefined
        ? String(arqueo.montoContado)
        : "";
  }
  if (elCajaArqueoResultado) {
    if (arqueo.montoContado === null || arqueo.montoContado === undefined) {
      elCajaArqueoResultado.textContent =
        "Al cerrar tu turno, cuenta el efectivo y presiona Cuadrar para verificar si falta o sobra.";
      elCajaArqueoResultado.className = "help-text";
    } else if (Math.abs(arqueo.diferencia) < 0.005) {
      elCajaArqueoResultado.textContent = `Cuadra exacto ✅ (${formatearPrecio(arqueo.montoContado)})`;
      elCajaArqueoResultado.className = "help-text profit-positive";
    } else if (arqueo.diferencia > 0) {
      elCajaArqueoResultado.textContent = `Sobrante de +${formatearPrecio(arqueo.diferencia)} (esperado ${formatearPrecio(arqueo.efectivoEsperado)})`;
      elCajaArqueoResultado.className = "help-text profit-positive";
    } else {
      elCajaArqueoResultado.textContent = `Faltante de -${formatearPrecio(Math.abs(arqueo.diferencia))} (esperado ${formatearPrecio(arqueo.efectivoEsperado)})`;
      elCajaArqueoResultado.className = "help-text profit-negative";
    }
  }
}

function guardarAperturaCaja() {
  const monto = Math.max(0, redondearMoneda(parseFloat(elCajaMontoInicial ? elCajaMontoInicial.value : "") || 0));
  const previo = estadoCaja.aperturas[fechaCajaActual] || {
    montoInicial: 0,
    montoContado: null,
    nota: "",
    hora: "",
    cerrado: false
  };
  estadoCaja.aperturas[fechaCajaActual] = {
    ...previo,
    montoInicial: monto,
    hora: previo.hora || new Date().toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" })
  };
  guardarEstadoCaja(estadoCaja);
  renderizarCajaDiaria();
  mostrarToast(`Sencillo inicial guardado (${formatearPrecio(monto)})`);
}

function agregarGastoCaja(event) {
  event.preventDefault();
  const concepto = elGastoConcepto ? elGastoConcepto.value.trim() : "";
  const monto = redondearMoneda(parseFloat(elGastoMonto ? elGastoMonto.value : "") || 0);
  if (!concepto || monto <= 0) {
    mostrarToast("Ingresa concepto y monto del gasto");
    return;
  }
  const gasto = {
    id: generarId(),
    fecha: fechaCajaActual || fechaHoyISO(),
    hora: new Date().toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" }),
    concepto,
    categoria: elGastoCategoria ? elGastoCategoria.value : "Otros",
    monto,
    metodo: elGastoMetodo ? elGastoMetodo.value : "Efectivo"
  };
  estadoCaja.gastos.unshift(gasto);
  guardarEstadoCaja(estadoCaja);
  if (elGastoConcepto) elGastoConcepto.value = "";
  if (elGastoMonto) elGastoMonto.value = "";
  renderizarCajaDiaria();
  mostrarToast(`Gasto registrado (-${formatearPrecio(monto)})`);
}

function eliminarGastoCaja(gastoId) {
  const idx = estadoCaja.gastos.findIndex((g) => g.id === gastoId);
  if (idx === -1) return;
  const eliminado = structuredClone(estadoCaja.gastos[idx]);
  estadoCaja.gastos.splice(idx, 1);
  guardarEstadoCaja(estadoCaja);
  renderizarCajaDiaria();
  mostrarToast(`Gasto "${eliminado.concepto}" eliminado`, {
    actionLabel: "Deshacer",
    onAction: () => {
      estadoCaja.gastos.splice(Math.min(idx, estadoCaja.gastos.length), 0, eliminado);
      guardarEstadoCaja(estadoCaja);
      renderizarCajaDiaria();
    }
  });
}

function guardarArqueoCaja() {
  const raw = elCajaMontoContado ? String(elCajaMontoContado.value).trim() : "";
  const montoContado = raw === "" ? null : Math.max(0, redondearMoneda(parseFloat(raw) || 0));
  const previo = estadoCaja.aperturas[fechaCajaActual] || {
    montoInicial: 0,
    montoContado: null,
    nota: "",
    hora: "",
    cerrado: false
  };
  estadoCaja.aperturas[fechaCajaActual] = {
    ...previo,
    montoContado,
    cerrado: montoContado !== null
  };
  guardarEstadoCaja(estadoCaja);
  renderizarCajaDiaria();
  mostrarToast(montoContado !== null ? "Arqueo de caja actualizado" : "Arqueo limpiado");
}

function compartirCierreCajaWhatsApp() {
  const arqueo = calcularArqueoDia(fechaCajaActual, ventas, estadoCaja);
  const texto = construirTextoCierreCaja(ajustes.nombreTienda, arqueo, formatearPrecio);
  window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, "_blank", "noopener");
}

function anularVenta(ventaId) {
  const venta = ventas.find((v) => v.id === ventaId);
  if (!venta) return;

  const tieneItems = Array.isArray(venta.items) && venta.items.length > 0;
  const msg = tieneItems
    ? `¿Anular la venta de "${venta.cliente}" (${formatearPrecio(
        venta.total
      )})?\n\nSe devolverá automáticamente el stock a los productos con inventario controlado.`
    : `¿Eliminar esta venta de "${venta.cliente}" (${formatearPrecio(venta.total)})?`;

  if (!confirm(msg)) return;

  let restaurados = 0;
  if (tieneItems) {
    venta.items.forEach((it) => {
      let prod = null;
      if (it.productoId) {
        prod = productos.find((p) => p.id === it.productoId);
      } else if (it.stockDescontado !== false) {
        const nombreLimpio = String(it.nombreBase || it.nombre || "").replace(/\s*\(Helada\)\s*$/i, "");
        const clave = normalizarBusqueda(nombreLimpio);
        if (clave) {
          prod = productos.find((p) => normalizarBusqueda(p.nombre) === clave);
        }
      }
      if (prod && prod.stock !== null && Number(it.cantidad) > 0) {
        prod.stock = Number((prod.stock + Number(it.cantidad)).toFixed(3));
        restaurados++;
      }
    });
    if (restaurados > 0) guardarProductos();
  }

  ventas = ventas.filter((v) => v.id !== ventaId);
  if (fiadoPickerAbiertoId === ventaId) fiadoPickerAbiertoId = null;
  if (ventaDetalleActualId === ventaId) {
    ventaDetalleActualId = null;
    if (elModalDetalleVenta && elModalDetalleVenta.open) elModalDetalleVenta.close();
  }
  guardarVentas();
  renderizarTodo();
  if (clienteDetalleActualId && elModalClientes && elModalClientes.open) {
    abrirDetalleCliente(clienteDetalleActualId);
  }
  mostrarToast(
    restaurados > 0
      ? `Venta anulada y stock devuelto (${restaurados} prod.)`
      : "Venta anulada del historial"
  );
}

function registrarAbonoFiado(ventaId, montoRaw, metodoPagoReal) {
  const venta = ventas.find((v) => v.id === ventaId);
  if (!venta || !esVentaFiadoPendiente(venta)) return;

  const saldoActual = saldoPendienteVenta(venta);
  const monto = redondearMoneda(montoRaw);
  if (Number.isNaN(monto) || monto <= 0) {
    mostrarToast("Ingresa un monto válido mayor a 0");
    return;
  }

  const hoy = fechaHoyISO();
  const horaStr = new Date().toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" });
  const montoAplicado = redondearMoneda(Math.min(saldoActual, monto));

  if (!Array.isArray(venta.abonos)) venta.abonos = [];
  venta.abonos.push({
    id: generarId(),
    fecha: hoy,
    hora: horaStr,
    monto: montoAplicado,
    metodo: metodoPagoReal
  });
  venta.fueFiado = true;

  const nuevoSaldo = saldoPendienteVenta(venta);
  if (nuevoSaldo <= 0.005) {
    venta.pagado = true;
    venta.metodoPago = metodoPagoReal;
    venta.fechaPago = hoy;
    fiadoPickerAbiertoId = null;
  }

  guardarVentas();
  renderizarResumen();
  renderizarSugerenciasClientes();
  if (ventaDetalleActualId === ventaId && elModalDetalleVenta && elModalDetalleVenta.open) {
    abrirModalDetalleVenta(ventaId);
  }
  if (clienteDetalleActualId && elModalClientes && elModalClientes.open) {
    abrirDetalleCliente(clienteDetalleActualId);
  }

  if (venta.pagado) {
    mostrarToast(
      `Fiado de ${venta.cliente} cancelado completo (${formatearPrecio(montoAplicado)} · ${metodoPagoReal})`
    );
  } else {
    mostrarToast(
      `Abono de ${formatearPrecio(montoAplicado)} (${metodoPagoReal}) · Falta ${formatearPrecio(nuevoSaldo)}`
    );
  }
}

function eliminarAbonoFiado(ventaId, abonoId) {
  const venta = ventas.find((v) => v.id === ventaId);
  if (!venta || !Array.isArray(venta.abonos)) return;
  const idx = venta.abonos.findIndex((a) => a.id === abonoId);
  if (idx === -1) return;
  const abono = structuredClone(venta.abonos[idx]);
  const estadoPrevio = {
    pagado: venta.pagado,
    metodoPago: venta.metodoPago,
    fechaPago: venta.fechaPago
  };

  venta.abonos.splice(idx, 1);
  if (venta.fueFiado) {
    const abonado = totalAbonadoVenta(venta);
    if (redondearMoneda(venta.total) - abonado > 0.005) {
      venta.pagado = false;
      venta.metodoPago = "Fiado";
      venta.fechaPago = "";
    }
  }

  guardarVentas();
  renderizarResumen();
  renderizarSugerenciasClientes();
  if (ventaDetalleActualId === ventaId && elModalDetalleVenta && elModalDetalleVenta.open) {
    abrirModalDetalleVenta(ventaId);
  }
  if (clienteDetalleActualId && elModalClientes && elModalClientes.open) {
    abrirDetalleCliente(clienteDetalleActualId);
  }
  mostrarToast(`Abono de ${formatearPrecio(abono.monto)} eliminado`, {
    actionLabel: "Deshacer",
    onAction: () => {
      const target = ventas.find((v) => v.id === ventaId);
      if (!target) return;
      if (!Array.isArray(target.abonos)) target.abonos = [];
      target.abonos.splice(Math.min(idx, target.abonos.length), 0, abono);
      target.pagado = estadoPrevio.pagado;
      target.metodoPago = estadoPrevio.metodoPago;
      target.fechaPago = estadoPrevio.fechaPago;
      guardarVentas();
      renderizarResumen();
      renderizarSugerenciasClientes();
      if (ventaDetalleActualId === ventaId && elModalDetalleVenta && elModalDetalleVenta.open) {
        abrirModalDetalleVenta(ventaId);
      }
      if (clienteDetalleActualId && elModalClientes && elModalClientes.open) {
        abrirDetalleCliente(clienteDetalleActualId);
      }
    }
  });
}

function marcarFiadoPagado(ventaId, metodoPagoReal) {
  const venta = ventas.find((v) => v.id === ventaId);
  if (!venta) return;

  const saldo = saldoPendienteVenta(venta);
  const hoy = fechaHoyISO();
  const horaStr = new Date().toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" });

  if (saldo > 0) {
    if (!Array.isArray(venta.abonos)) venta.abonos = [];
    venta.abonos.push({
      id: generarId(),
      fecha: hoy,
      hora: horaStr,
      monto: saldo,
      metodo: metodoPagoReal
    });
  }

  venta.pagado = true;
  venta.fueFiado = true;
  venta.metodoPago = metodoPagoReal;
  venta.fechaPago = hoy;
  fiadoPickerAbiertoId = null;
  guardarVentas();
  renderizarResumen();
  renderizarSugerenciasClientes();
  if (ventaDetalleActualId === ventaId && elModalDetalleVenta && elModalDetalleVenta.open) {
    abrirModalDetalleVenta(ventaId);
  }
  if (clienteDetalleActualId && elModalClientes && elModalClientes.open) {
    abrirDetalleCliente(clienteDetalleActualId);
  }
  mostrarToast(
    `Fiado de ${venta.cliente} cancelado (${formatearPrecio(saldo || venta.total)} · ${metodoPagoReal})`
  );
}

function construirTextoDetalleVenta(venta) {
  const items = Array.isArray(venta.items) ? venta.items : [];
  const detalle = items
    .map(
      (it) =>
        `• ${formatearCantidad(it.cantidad)} x ${it.nombre} (${formatearPrecio(
          it.precio
        )}) = *${formatearPrecio(it.subtotal ?? it.precio * it.cantidad)}*`
    )
    .join("\n");
  const tienda = ajustes.nombreTienda || "la tienda";
  const esPendiente = esVentaFiadoPendiente(venta);
  const abonado = totalAbonadoVenta(venta);
  const saldo = saldoPendienteVenta(venta);

  const encabezado = esPendiente
    ? `Hola *${venta.cliente}*, te comparto el detalle de tu cuenta pendiente en *${tienda}* (${formatearFechaCorta(
        venta.fecha
      )}):`
    : `*${tienda}* — Detalle de compra de *${venta.cliente}* (${formatearFechaCorta(
        venta.fecha
      )} · ${venta.hora}):`;
  const desc =
    Number(venta.descuento || 0) > 0
      ? `\nSubtotal: ${formatearPrecio(venta.subtotal)}\nDescuento: -${formatearPrecio(venta.descuento)}`
      : "";

  let pie = "";
  if (esPendiente) {
    if (abonado > 0) {
      pie = `Total cuenta: ${formatearPrecio(venta.total)}\nAbonado: -${formatearPrecio(
        abonado
      )}\n*Falta pagar: ${formatearPrecio(saldo)}*`;
    } else {
      pie = `*Total pendiente: ${formatearPrecio(venta.total)}*`;
    }
  } else {
    pie = `*Total pagado: ${formatearPrecio(venta.total)}* (${formatearResumenPagosVenta(
      venta,
      formatearPrecio
    )})`;
  }
  return `${encabezado}\n\n${detalle || "(Sin detalle de productos)"}${desc}\n\n${pie}`;
}

function construirDatosTicketVenta(venta) {
  const items = Array.isArray(venta.items)
    ? venta.items.map((it) => ({
        nombre: it.nombre,
        cantidad: it.cantidad,
        precio: it.precio,
        subtotal: it.subtotal ?? it.precio * it.cantidad
      }))
    : [];
  const esPendiente = esVentaFiadoPendiente(venta);
  const abonado = totalAbonadoVenta(venta);
  const saldo = saldoPendienteVenta(venta);
  return {
    nombreTienda: ajustes.nombreTienda || "PrecioTienda",
    cliente: venta.cliente || "Cliente",
    fechaTexto: `${formatearFechaCorta(venta.fecha)}${venta.hora ? ` · ${venta.hora}` : ""}`,
    metodoTexto: esPendiente
      ? abonado > 0
        ? "Fiado (abono parcial)"
        : "Fiado pendiente"
      : formatearResumenPagosVenta(venta, formatearPrecio),
    items,
    subtotal: venta.subtotal ?? venta.total,
    descuento: Number(venta.descuento || 0),
    total: venta.total,
    abonado: esPendiente ? abonado : 0,
    saldoPendiente: esPendiente ? saldo : 0,
    esFiadoPendiente: esPendiente,
    formatearPrecio,
    formatearCantidad
  };
}

async function compartirTicketVentaPNG(ventaId) {
  const venta = ventas.find((v) => v.id === ventaId);
  if (!venta) return;
  await abrirVistaPreviaTicket(construirDatosTicketVenta(venta));
}

function recordarFiadoWhatsApp(venta) {
  const texto = construirTextoDetalleVenta(venta);
  window.open(obtenerUrlWhatsApp(texto, venta.cliente), "_blank", "noopener");
}

// --- Modal Detalle de Venta / Fiado ---
function abrirModalDetalleVenta(ventaId) {
  const venta = ventas.find((v) => v.id === ventaId);
  if (!venta || !elModalDetalleVenta) return;

  ventaDetalleActualId = venta.id;
  const esPendiente = esVentaFiadoPendiente(venta);
  const abonado = totalAbonadoVenta(venta);
  const saldo = saldoPendienteVenta(venta);
  const abonos = Array.isArray(venta.abonos) ? venta.abonos : [];
  const cliReg = buscarClientePorNombre(venta.cliente);

  elDetalleVentaTitulo.textContent = esPendiente ? "Detalle de cuenta fiada" : "Detalle de venta";
  elDetalleVentaCliente.textContent = venta.cliente || "Cliente";

  if (esPendiente) {
    if (abonado > 0) {
      elDetalleVentaEstado.textContent = "Abono parcial";
      elDetalleVentaEstado.className = "expiry-pill is-soon";
    } else {
      elDetalleVentaEstado.textContent = "Fiado pendiente";
      elDetalleVentaEstado.className = "expiry-pill is-expired";
    }
  } else if (venta.fueFiado && venta.pagado) {
    const fPago = venta.fechaPago ? ` el ${formatearFechaCorta(venta.fechaPago)}` : "";
    elDetalleVentaEstado.textContent = `Pagado (${venta.metodoPago}${fPago})`;
    elDetalleVentaEstado.className = "stock-pill stock-ok";
  } else {
    elDetalleVentaEstado.textContent = formatearResumenPagosVenta(venta, formatearPrecio);
    elDetalleVentaEstado.className = "badge";
  }

  elDetalleVentaFecha.textContent = `Fecha: ${formatearFechaCorta(venta.fecha)} · ${venta.hora || ""}`;

  if (cliReg && (cliReg.telefono || cliReg.nota)) {
    const partes = [];
    if (cliReg.telefono) partes.push(`WhatsApp: ${cliReg.telefono}`);
    if (cliReg.nota) partes.push(cliReg.nota);
    elDetalleVentaTelefono.textContent = partes.join(" · ");
    elDetalleVentaTelefono.classList.remove("hidden");
  } else {
    elDetalleVentaTelefono.classList.add("hidden");
  }

  // Productos llevados
  elDetalleVentaItems.innerHTML = "";
  const items = Array.isArray(venta.items) ? venta.items : [];
  if (items.length === 0) {
    elDetalleVentaItems.innerHTML =
      '<p class="help-text">Esta venta no tiene productos detallados.</p>';
  } else {
    items.forEach((it) => {
      const row = document.createElement("div");
      row.className = "sale-detail-item";

      const left = document.createElement("div");
      const nameEl = document.createElement("strong");
      nameEl.textContent = `${formatearCantidad(it.cantidad)} x ${it.nombre}`;
      const subEl = document.createElement("div");
      subEl.className = "help-text";
      subEl.textContent = `${formatearPrecio(it.precio)} c/u`;
      left.append(nameEl, subEl);

      const right = document.createElement("strong");
      right.className = "price-cell";
      right.textContent = formatearPrecio(it.subtotal ?? Number(it.precio || 0) * Number(it.cantidad || 1));

      row.append(left, right);
      elDetalleVentaItems.appendChild(row);
    });
  }

  // Totales
  elDetalleVentaTotales.innerHTML = "";
  const agregarFilaTotal = (label, valor, claseExtra = "", valorClase = "") => {
    const r = document.createElement("div");
    r.className = `sale-detail-total-row ${claseExtra}`.trim();
    const l = document.createElement("span");
    l.textContent = label;
    const v = document.createElement("strong");
    if (valorClase) v.className = valorClase;
    v.textContent = valor;
    r.append(l, v);
    elDetalleVentaTotales.appendChild(r);
  };

  if (Number(venta.descuento || 0) > 0) {
    agregarFilaTotal("Subtotal", formatearPrecio(venta.subtotal));
    agregarFilaTotal("Descuento", `-${formatearPrecio(venta.descuento)}`, "", "profit-negative");
  }
  if (esPendiente && abonado > 0) {
    agregarFilaTotal("Total de la cuenta", formatearPrecio(venta.total));
    agregarFilaTotal("Total abonado", `-${formatearPrecio(abonado)}`, "", "profit-positive");
    agregarFilaTotal("Falta pagar", formatearPrecio(saldo), "is-main", "profit-negative");
  } else {
    agregarFilaTotal(
      esPendiente ? "Total pendiente" : "Total cobrado",
      formatearPrecio(venta.total),
      "is-main",
      esPendiente ? "profit-negative" : "accent-value"
    );
  }
  if (venta.ganancia !== undefined && venta.ganancia !== null) {
    agregarFilaTotal(
      "Ganancia estimada",
      formatearPrecio(venta.ganancia),
      "",
      Number(venta.ganancia) >= 0 ? "profit-positive" : "profit-negative"
    );
  }

  // Historial de abonos registrados
  if (elDetalleVentaAbonos) {
    elDetalleVentaAbonos.innerHTML = "";
    if (abonos.length > 0) {
      const title = document.createElement("div");
      title.className = "fiado-abonos-title";
      const tLeft = document.createElement("span");
      tLeft.textContent = `Abonos registrados (${abonos.length})`;
      const tRight = document.createElement("span");
      tRight.className = "profit-positive";
      tRight.textContent = formatearPrecio(abonado);
      title.append(tLeft, tRight);

      const list = document.createElement("div");
      list.className = "fiado-abonos-list";

      abonos.forEach((ab) => {
        const item = document.createElement("div");
        item.className = "fiado-abono-item";

        const left = document.createElement("span");
        left.textContent = `${formatearFechaCorta(ab.fecha)}${ab.hora ? ` · ${ab.hora}` : ""} · ${ab.metodo}`;

        const right = document.createElement("div");
        right.className = "fiado-abono-item-right";

        const montoStrong = document.createElement("strong");
        montoStrong.className = "profit-positive";
        montoStrong.textContent = formatearPrecio(ab.monto);

        const btnQuitar = document.createElement("button");
        btnQuitar.type = "button";
        btnQuitar.className = "btn-icon delete";
        btnQuitar.innerHTML = SVG_TRASH;
        btnQuitar.title = "Quitar este abono";
        btnQuitar.addEventListener("click", () => eliminarAbonoFiado(venta.id, ab.id));

        right.append(montoStrong, btnQuitar);
        item.append(left, right);
        list.appendChild(item);
      });

      elDetalleVentaAbonos.append(title, list);
      elDetalleVentaAbonos.classList.remove("hidden");
    } else {
      elDetalleVentaAbonos.classList.add("hidden");
    }
  }

  if (elDetalleAbonoMonto) {
    elDetalleAbonoMonto.value = "";
    elDetalleAbonoMonto.max = String(saldo);
    elDetalleAbonoMonto.placeholder = `Monto (máx. ${saldo.toFixed(2)})`;
  }
  if (elDetalleVentaCancelarLabel) {
    elDetalleVentaCancelarLabel.innerHTML = `<strong>O cancelar completo (${formatearPrecio(saldo)}):</strong>`;
  }

  elDetalleVentaFiadoBar.classList.toggle("hidden", !esPendiente);
  if (!elModalDetalleVenta.open) {
    elModalDetalleVenta.showModal();
  }
}

// --- Modal Clientes Registrados ---
function limpiarFormCliente() {
  if (!elFormCliente) return;
  elFormCliente.reset();
  elClienteId.value = "";
  elBtnGuardarCliente.textContent = "Guardar cliente";
  elBtnCancelarEdicionCliente.classList.add("hidden");
}

function mostrarListaClientesVista() {
  clienteDetalleActualId = null;
  if (elClientesModalTitulo) elClientesModalTitulo.textContent = "Clientes registrados";
  if (elClientesVistaLista) elClientesVistaLista.classList.remove("hidden");
  if (elClientesVistaDetalle) elClientesVistaDetalle.classList.add("hidden");
  renderizarListaClientes();
}

function abrirModalClientes() {
  if (!elModalClientes) return;
  limpiarFormCliente();
  if (elClientesBuscar) elClientesBuscar.value = "";
  mostrarListaClientesVista();
  elModalClientes.showModal();
  elClienteNombre.focus();
}

function abrirDetalleCliente(clienteId) {
  const cli = clientes.find((c) => c.id === clienteId);
  if (!cli) {
    mostrarListaClientesVista();
    return;
  }

  clienteDetalleActualId = cli.id;
  if (elClientesModalTitulo) elClientesModalTitulo.textContent = "Historial del cliente";
  if (elClientesVistaLista) elClientesVistaLista.classList.add("hidden");
  if (elClientesVistaDetalle) elClientesVistaDetalle.classList.remove("hidden");

  const clave = normalizarBusqueda(cli.nombre);
  const historial = ventas.filter((v) => normalizarBusqueda(v.cliente) === clave);
  const pendientes = historial.filter(esVentaFiadoPendiente);
  const pagadas = historial.filter((v) => !esVentaFiadoPendiente(v));
  const ordenadas = [...pendientes, ...pagadas];

  const totalDeuda = redondearMoneda(
    pendientes.reduce((acc, v) => acc + saldoPendienteVenta(v), 0)
  );
  const totalComprado = redondearMoneda(
    historial.reduce((acc, v) => acc + Number(v.total || 0), 0)
  );

  elClienteDetalleNombre.textContent = cli.nombre;
  const infoPartes = [];
  if (cli.telefono) infoPartes.push(`WhatsApp: ${cli.telefono}`);
  if (cli.nota) infoPartes.push(cli.nota);
  elClienteDetalleInfo.textContent =
    infoPartes.length > 0 ? infoPartes.join(" · ") : "Sin teléfono ni nota registrada.";

  elClienteDetalleDeuda.textContent = formatearPrecio(totalDeuda);
  elClienteDetalleDeuda.className = totalDeuda > 0 ? "profit-negative" : "profit-positive";
  elClienteDetalleTotal.textContent = formatearPrecio(totalComprado);
  elClienteDetalleCompras.textContent = String(historial.length);

  if (pendientes.length > 0) {
    if (elClienteAbonoMonto) {
      elClienteAbonoMonto.value = "";
      elClienteAbonoMonto.max = String(totalDeuda);
      elClienteAbonoMonto.placeholder = `Monto (máx. ${totalDeuda.toFixed(2)})`;
    }
    elClienteDetalleCobrarLabel.innerHTML = `<strong>O cancelar todo (${pendientes.length} ${
      pendientes.length === 1 ? "cuenta fiada" : "cuentas fiadas"
    } · ${formatearPrecio(totalDeuda)}):</strong>`;
    elClienteDetalleCobrarBar.classList.remove("hidden");
  } else {
    elClienteDetalleCobrarBar.classList.add("hidden");
  }

  elClienteDetalleVentas.innerHTML = "";
  if (ordenadas.length === 0) {
    elClienteDetalleVentas.innerHTML =
      '<p class="help-text">Este cliente todavía no tiene compras registradas en el historial.</p>';
  } else {
    ordenadas.forEach((v) => {
      const esPend = esVentaFiadoPendiente(v);
      const abonado = totalAbonadoVenta(v);
      const saldo = saldoPendienteVenta(v);

      const row = document.createElement("div");
      row.className = "sale-item is-clickable";
      row.title = "Toca para ver los productos de esta compra";
      row.addEventListener("click", () => abrirModalDetalleVenta(v.id));

      const left = document.createElement("div");
      const topLine = document.createElement("div");
      const fechaStrong = document.createElement("strong");
      fechaStrong.textContent = `${formatearFechaCorta(v.fecha)} · ${v.hora || ""}`;
      topLine.appendChild(fechaStrong);
      if (esPend) {
        const badge = document.createElement("span");
        badge.className = abonado > 0 ? "expiry-pill is-soon" : "expiry-pill is-expired";
        badge.style.marginLeft = "0.4rem";
        badge.textContent = abonado > 0 ? "Abono parcial" : "Fiado pend.";
        topLine.appendChild(badge);
      }

      const cantItems = Array.isArray(v.items) ? v.items.length : 0;
      const meta = document.createElement("div");
      meta.className = "help-text";
      const estadoTxt = esPend
        ? abonado > 0
          ? `Abonó ${formatearPrecio(abonado)} de ${formatearPrecio(v.total)}`
          : "Pendiente de pago"
        : v.fueFiado && v.pagado
        ? `Pagado (${v.metodoPago})`
        : v.metodoPago;
      meta.textContent = `${estadoTxt} · ${cantItems} ${cantItems === 1 ? "item" : "items"}`;

      const hint = document.createElement("div");
      hint.className = "sale-detail-hint";
      hint.textContent = "Ver productos y abonos →";
      left.append(topLine, meta, hint);

      const right = document.createElement("div");
      right.className = "fiado-saldo-stack";
      const montoMain = document.createElement("strong");
      montoMain.className = esPend ? "profit-negative" : "price-cell";
      montoMain.textContent = formatearPrecio(esPend ? saldo : v.total);
      right.appendChild(montoMain);
      if (esPend && abonado > 0) {
        const montoSub = document.createElement("span");
        montoSub.className = "fiado-saldo-sub";
        montoSub.textContent = `de ${formatearPrecio(v.total)}`;
        right.appendChild(montoSub);
      }

      row.append(left, right);
      elClienteDetalleVentas.appendChild(row);
    });
  }
}

function abonarFiadosCliente(clienteId, montoRaw, metodoPagoReal) {
  const cli = clientes.find((c) => c.id === clienteId);
  if (!cli) return;

  const clave = normalizarBusqueda(cli.nombre);
  const pendientes = ventas
    .filter((v) => esVentaFiadoPendiente(v) && normalizarBusqueda(v.cliente) === clave)
    .reverse(); // Más antiguas primero (FIFO)
  if (pendientes.length === 0) return;

  const totalDeuda = redondearMoneda(
    pendientes.reduce((acc, v) => acc + saldoPendienteVenta(v), 0)
  );
  const monto = redondearMoneda(montoRaw);
  if (Number.isNaN(monto) || monto <= 0) {
    mostrarToast("Escribe cuánto está abonando el cliente");
    if (elClienteAbonoMonto) elClienteAbonoMonto.focus();
    return;
  }

  let restante = redondearMoneda(Math.min(totalDeuda, monto));
  const totalAplicado = restante;
  const hoy = fechaHoyISO();
  const horaStr = new Date().toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" });

  pendientes.forEach((v) => {
    if (restante <= 0.005) return;
    const saldo = saldoPendienteVenta(v);
    if (saldo <= 0) return;
    const aplicado = redondearMoneda(Math.min(saldo, restante));
    if (!Array.isArray(v.abonos)) v.abonos = [];
    v.abonos.push({
      id: generarId(),
      fecha: hoy,
      hora: horaStr,
      monto: aplicado,
      metodo: metodoPagoReal
    });
    v.fueFiado = true;
    restante = redondearMoneda(restante - aplicado);
    if (saldoPendienteVenta(v) <= 0.005) {
      v.pagado = true;
      v.metodoPago = metodoPagoReal;
      v.fechaPago = hoy;
    }
  });

  guardarVentas();
  renderizarResumen();
  renderizarSugerenciasClientes();
  if (elModalClientes && elModalClientes.open) {
    abrirDetalleCliente(clienteId);
  }

  const nuevaDeuda = deudaFiadoCliente(cli.nombre).total;
  if (nuevaDeuda <= 0.005) {
    mostrarToast(`Deuda de ${cli.nombre} cancelada completa (${formatearPrecio(totalAplicado)} · ${metodoPagoReal})`);
  } else {
    mostrarToast(
      `Abono de ${formatearPrecio(totalAplicado)} a ${cli.nombre} (${metodoPagoReal}) · Falta ${formatearPrecio(nuevaDeuda)}`
    );
  }
}

function cobrarTodosFiadosCliente(clienteId, metodoPagoReal) {
  const cli = clientes.find((c) => c.id === clienteId);
  if (!cli) return;

  const clave = normalizarBusqueda(cli.nombre);
  const pendientes = ventas.filter(
    (v) => esVentaFiadoPendiente(v) && normalizarBusqueda(v.cliente) === clave
  );
  if (pendientes.length === 0) return;

  const total = redondearMoneda(
    pendientes.reduce((acc, v) => acc + saldoPendienteVenta(v), 0)
  );
  if (
    !confirm(
      `¿Cancelar el saldo total de ${pendientes.length} cuenta(s) fiadas de "${cli.nombre}" (${formatearPrecio(
        total
      )}) en ${metodoPagoReal}?`
    )
  ) {
    return;
  }

  const hoy = fechaHoyISO();
  const horaStr = new Date().toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" });
  pendientes.forEach((v) => {
    const saldo = saldoPendienteVenta(v);
    if (saldo > 0) {
      if (!Array.isArray(v.abonos)) v.abonos = [];
      v.abonos.push({
        id: generarId(),
        fecha: hoy,
        hora: horaStr,
        monto: saldo,
        metodo: metodoPagoReal
      });
    }
    v.pagado = true;
    v.fueFiado = true;
    v.metodoPago = metodoPagoReal;
    v.fechaPago = hoy;
  });

  guardarVentas();
  renderizarResumen();
  renderizarSugerenciasClientes();
  if (elModalClientes && elModalClientes.open) {
    abrirDetalleCliente(clienteId);
  }
  mostrarToast(`Cobrado todo a ${cli.nombre} (${formatearPrecio(total)} · ${metodoPagoReal})`);
}

function renderizarListaClientes() {
  if (!elClientesLista) return;
  const q = normalizarBusqueda(elClientesBuscar ? elClientesBuscar.value : "");
  const filtrados = [...clientes]
    .filter((c) => {
      if (!q) return true;
      return (
        normalizarBusqueda(c.nombre).includes(q) ||
        String(c.telefono || "").includes(q) ||
        normalizarBusqueda(c.nota || "").includes(q)
      );
    })
    .sort((a, b) => {
      const da = deudaFiadoCliente(a.nombre).total;
      const db = deudaFiadoCliente(b.nombre).total;
      if (da !== db) return db - da;
      return a.nombre.localeCompare(b.nombre, "es");
    });

  elClientesLista.innerHTML = "";
  if (filtrados.length === 0) {
    elClientesLista.innerHTML =
      '<p class="help-text">No hay clientes registrados aún. Agrega uno arriba o guarda una venta con nombre de cliente en <strong>Lista</strong>.</p>';
    return;
  }

  filtrados.forEach((cli) => {
    const deuda = deudaFiadoCliente(cli.nombre);
    const cantCompras = ventas.filter(
      (v) => normalizarBusqueda(v.cliente) === normalizarBusqueda(cli.nombre)
    ).length;

    const row = document.createElement("div");
    row.className = "client-row is-clickable";
    row.title = "Toca para ver historial y fiados de este cliente";
    row.addEventListener("click", (e) => {
      if (e.target.closest("button")) return;
      abrirDetalleCliente(cli.id);
    });

    const info = document.createElement("div");
    info.className = "client-row-info";
    const nameRow = document.createElement("div");
    const strong = document.createElement("strong");
    strong.textContent = cli.nombre;
    nameRow.appendChild(strong);
    if (deuda.total > 0) {
      const debtPill = document.createElement("span");
      debtPill.className = "expiry-pill is-expired";
      debtPill.style.marginLeft = "0.4rem";
      debtPill.textContent = `Debe ${formatearPrecio(deuda.total)}`;
      nameRow.appendChild(debtPill);
    }

    const sub = document.createElement("div");
    sub.className = "help-text";
    const partes = [];
    if (cli.telefono) partes.push(cli.telefono);
    if (cli.nota) partes.push(cli.nota);
    partes.push(`${cantCompras} ${cantCompras === 1 ? "compra" : "compras"}`);
    sub.textContent = partes.join(" · ");

    const hint = document.createElement("div");
    hint.className = "sale-detail-hint";
    hint.textContent = deuda.total > 0 ? "Ver fiados y cobrar →" : "Ver historial →";
    info.append(nameRow, sub, hint);

    const actions = document.createElement("div");
    actions.className = "client-row-actions";

    const btnUsar = document.createElement("button");
    btnUsar.type = "button";
    btnUsar.className = "btn btn-sm btn-primary";
    btnUsar.textContent = "Usar";
    btnUsar.title = "Seleccionar este cliente en la Lista actual";
    btnUsar.addEventListener("click", (e) => {
      e.stopPropagation();
      cuentaActiva().cliente = cli.nombre;
      guardarCuentas();
      elModalClientes.close();
      cambiarVista("lista");
      renderizarListaCuenta();
      mostrarToast(`Cliente seleccionado: ${cli.nombre}`);
    });

    const btnWa = document.createElement("button");
    btnWa.type = "button";
    btnWa.className = "btn-icon";
    btnWa.innerHTML = SVG_MSG;
    btnWa.title = deuda.total > 0 ? "Enviar detalle total de fiados por WhatsApp" : "Escribir por WhatsApp";
    btnWa.addEventListener("click", (e) => {
      e.stopPropagation();
      recordarDeudaTotalClienteWhatsApp(cli);
    });

    const btnEdit = document.createElement("button");
    btnEdit.type = "button";
    btnEdit.className = "btn-icon";
    btnEdit.innerHTML = SVG_EDIT;
    btnEdit.title = "Editar cliente";
    btnEdit.addEventListener("click", (e) => {
      e.stopPropagation();
      elClienteId.value = cli.id;
      elClienteNombre.value = cli.nombre;
      elClienteTelefono.value = cli.telefono || "";
      elClienteNota.value = cli.nota || "";
      elBtnGuardarCliente.textContent = "Actualizar cliente";
      elBtnCancelarEdicionCliente.classList.remove("hidden");
      elClienteNombre.focus();
    });

    const btnDel = document.createElement("button");
    btnDel.type = "button";
    btnDel.className = "btn-icon delete";
    btnDel.innerHTML = SVG_TRASH;
    btnDel.title = "Eliminar cliente";
    btnDel.addEventListener("click", (e) => {
      e.stopPropagation();
      if (!confirm(`¿Eliminar a "${cli.nombre}" de clientes registrados? (Sus ventas en el historial se mantienen).`)) {
        return;
      }
      clientes = clientes.filter((c) => c.id !== cli.id);
      guardarClientes();
      renderizarListaClientes();
      renderizarSugerenciasClientes();
      mostrarToast("Cliente eliminado");
    });

    actions.append(btnUsar, btnWa, btnEdit, btnDel);
    row.append(info, actions);
    elClientesLista.appendChild(row);
  });
}

function guardarClienteFormulario(event) {
  event.preventDefault();
  const id = elClienteId.value.trim();
  const nombre = elClienteNombre.value.trim();
  const telefono = elClienteTelefono.value.trim();
  const nota = elClienteNota.value.trim();

  if (!nombre) return;

  if (id) {
    clientes = clientes.map((c) => (c.id === id ? { ...c, nombre, telefono, nota } : c));
    mostrarToast("Cliente actualizado");
  } else {
    const existente = buscarClientePorNombre(nombre);
    if (existente) {
      clientes = clientes.map((c) =>
        c.id === existente.id
          ? { ...c, nombre, telefono: telefono || c.telefono, nota: nota || c.nota }
          : c
      );
      mostrarToast("Cliente ya existía, datos actualizados");
    } else {
      clientes.push({ id: generarId(), nombre, telefono, nota });
      mostrarToast(`Cliente "${nombre}" guardado`);
    }
  }

  clientes.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  guardarClientes();
  limpiarFormCliente();
  renderizarListaClientes();
  renderizarSugerenciasClientes();
}

function recordarDeudaTotalClienteWhatsApp(cli) {
  const pendientes = ventas.filter(
    (v) => esVentaFiadoPendiente(v) && normalizarBusqueda(v.cliente) === normalizarBusqueda(cli.nombre)
  );
  const tienda = ajustes.nombreTienda || "la tienda";

  if (pendientes.length === 0) {
    const saludo = `Hola *${cli.nombre}*, te escribimos desde *${tienda}*.`;
    window.open(obtenerUrlWhatsApp(saludo, cli.nombre), "_blank", "noopener");
    return;
  }

  if (pendientes.length === 1) {
    recordarFiadoWhatsApp(pendientes[0]);
    return;
  }

  const totalDeuda = redondearMoneda(
    pendientes.reduce((acc, v) => acc + saldoPendienteVenta(v), 0)
  );
  const bloques = pendientes.map((v) => {
    const itemsTxt = (v.items || [])
      .map((it) => `  - ${formatearCantidad(it.cantidad)} x ${it.nombre} (${formatearPrecio(it.subtotal ?? it.precio * it.cantidad)})`)
      .join("\n");
    const abonado = totalAbonadoVenta(v);
    const saldo = saldoPendienteVenta(v);
    const resumenMonto =
      abonado > 0
        ? `Total ${formatearPrecio(v.total)} · Abonó ${formatearPrecio(abonado)} · Falta ${formatearPrecio(saldo)}`
        : formatearPrecio(saldo);
    return `• *${formatearFechaCorta(v.fecha)} (${resumenMonto})*\n${itemsTxt}`;
  });

  const texto = `Hola *${cli.nombre}*, te comparto el detalle de tus cuentas pendientes en *${tienda}*:\n\n${bloques.join(
    "\n\n"
  )}\n\n*Total pendiente: ${formatearPrecio(totalDeuda)}*`;
  window.open(obtenerUrlWhatsApp(texto, cli.nombre), "_blank", "noopener");
}

function limpiarVentasHoy() {
  const visibles = obtenerVentasPorPeriodo(periodoResumen);
  const etq = etiquetaPeriodoResumen(periodoResumen);
  if (visibles.length === 0) {
    mostrarToast(`No hay ventas en ${etq.corto} para limpiar`);
    return;
  }
  if (
    !confirm(
      `¿Borrar las ${visibles.length} venta(s) de "${etq.corto}" del historial? (Esto no modifica tu stock actual).`
    )
  ) {
    return;
  }
  const idsBorrar = new Set(visibles.map((v) => v.id));
  ventas = ventas.filter((v) => !idsBorrar.has(v.id));
  fiadoPickerAbiertoId = null;
  guardarVentas();
  renderizarResumen();
  mostrarToast(`Historial (${etq.corto}) limpiado`);
}

function compartirPedidoReposicion() {
  const paraReponer = productos.filter(esStockBajo);
  if (paraReponer.length === 0) {
    mostrarToast("No hay productos por reponer");
    return;
  }
  const grupos = agruparReposicionPorProveedor(paraReponer);
  const texto = construirTextoPedidoAgrupado(ajustes.nombreTienda, grupos, formatearCantidad);
  window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, "_blank", "noopener");
}

// --- Sección Completa de Clientes (v2.7.0) ---
let clienteExpandidoId = null;
let filtroClientesSec = "todos"; // "todos" | "deuda" | "caseros" | "contado"

function estadisticasCliente(cli) {
  const clave = normalizarBusqueda(cli.nombre);
  const historial = ventas.filter((v) => normalizarBusqueda(v.cliente) === clave);
  const pendientes = historial.filter(esVentaFiadoPendiente);
  const pagadas = historial.filter((v) => !esVentaFiadoPendiente(v));
  const ordenadas = [...pendientes, ...pagadas];
  const totalDeuda = redondearMoneda(
    pendientes.reduce((acc, v) => acc + saldoPendienteVenta(v), 0)
  );
  const totalComprado = redondearMoneda(
    historial.reduce((acc, v) => acc + Number(v.total || 0), 0)
  );
  const ultimaFecha = historial.length > 0 ? historial[0].fecha : "";
  const esCasero = cli.etiqueta === "casero" || historial.length >= 3;
  const superoTope = cli.topeFiado !== null && cli.topeFiado > 0 && totalDeuda > cli.topeFiado;
  return {
    historial,
    pendientes,
    pagadas,
    ordenadas,
    totalDeuda,
    totalComprado,
    cantidadCompras: historial.length,
    ultimaFecha,
    esCasero,
    superoTope
  };
}

function actualizarBadgeClientes() {
  const deudoresSet = new Set();
  ventas.forEach((v) => {
    if (esVentaFiadoPendiente(v) && saldoPendienteVenta(v) > 0) {
      deudoresSet.add(normalizarBusqueda(v.cliente || "cliente"));
    }
  });
  const cant = deudoresSet.size;
  [elBadgeClientesDesktop, elBadgeClientesMobile].forEach((badge) => {
    if (!badge) return;
    badge.textContent = String(cant);
    badge.classList.toggle("hidden", cant === 0);
  });
}

function abrirFormClienteSeccion(cli = null) {
  if (!elClientesFormCard || !elFormClienteSeccion) return;
  elFormClienteSeccion.reset();
  if (cli) {
    elSecClienteFormTitulo.textContent = `Editar cliente: ${cli.nombre}`;
    elSecClienteId.value = cli.id;
    elSecClienteNombre.value = cli.nombre || "";
    elSecClienteTelefono.value = cli.telefono || "";
    elSecClienteEtiqueta.value = cli.etiqueta || "";
    elSecClienteTope.value = cli.topeFiado !== null && cli.topeFiado !== undefined ? String(cli.topeFiado) : "";
    elSecClienteNota.value = cli.nota || "";
    elBtnSecGuardarCliente.textContent = "Actualizar cliente";
  } else {
    elSecClienteFormTitulo.textContent = "Nuevo cliente";
    elSecClienteId.value = "";
    elBtnSecGuardarCliente.textContent = "Guardar cliente";
  }
  elClientesFormCard.classList.remove("hidden");
  elSecClienteNombre.focus();
}

function cerrarFormClienteSeccion() {
  if (!elClientesFormCard || !elFormClienteSeccion) return;
  elFormClienteSeccion.reset();
  elSecClienteId.value = "";
  elClientesFormCard.classList.add("hidden");
}

function guardarClienteSeccion(event) {
  event.preventDefault();
  const id = elSecClienteId.value.trim();
  const nombre = elSecClienteNombre.value.trim();
  const telefono = elSecClienteTelefono.value.trim();
  const etiqueta = ["casero", "puntual", "contado"].includes(elSecClienteEtiqueta.value)
    ? elSecClienteEtiqueta.value
    : "";
  const topeVal = parseFloat(elSecClienteTope.value);
  const topeFiado = !Number.isNaN(topeVal) && topeVal > 0 ? redondearMoneda(topeVal) : null;
  const nota = elSecClienteNota.value.trim();

  if (!nombre) return;

  if (id) {
    clientes = clientes.map((c) =>
      c.id === id ? { ...c, nombre, telefono, etiqueta, topeFiado, nota } : c
    );
    mostrarToast("Cliente actualizado");
  } else {
    const existente = buscarClientePorNombre(nombre);
    if (existente) {
      clientes = clientes.map((c) =>
        c.id === existente.id
          ? {
              ...c,
              nombre,
              telefono: telefono || c.telefono,
              etiqueta: etiqueta || c.etiqueta,
              topeFiado: topeFiado !== null ? topeFiado : c.topeFiado,
              nota: nota || c.nota
            }
          : c
      );
      clienteExpandidoId = existente.id;
      mostrarToast("Cliente ya existía, datos actualizados");
    } else {
      const nuevo = { id: generarId(), nombre, telefono, etiqueta, topeFiado, nota };
      clientes.push(nuevo);
      clienteExpandidoId = nuevo.id;
      mostrarToast(`Cliente "${nombre}" guardado`);
    }
  }

  clientes.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  guardarClientes();
  cerrarFormClienteSeccion();
  renderizarSeccionClientes();
  renderizarSugerenciasClientes();
}

function crearPillEtiquetaCliente(etiqueta, esFrecuente = false) {
  if (etiqueta === "casero") {
    const p = document.createElement("span");
    p.className = "client-tag-pill is-casero";
    p.textContent = "★ Casero VIP";
    return p;
  }
  if (etiqueta === "puntual") {
    const p = document.createElement("span");
    p.className = "client-tag-pill is-puntual";
    p.textContent = "Fía puntual";
    return p;
  }
  if (etiqueta === "contado") {
    const p = document.createElement("span");
    p.className = "client-tag-pill is-contado";
    p.textContent = "Solo contado";
    return p;
  }
  if (esFrecuente) {
    const p = document.createElement("span");
    p.className = "client-tag-pill is-casero";
    p.textContent = "★ Frecuente";
    return p;
  }
  return null;
}

function renderizarSeccionClientes() {
  if (!elClientesSeccionLista) return;

  const conStats = clientes.map((cli) => ({ cli, stats: estadisticasCliente(cli) }));
  const totalClientes = conStats.length;
  const conDeudaList = conStats.filter((x) => x.stats.totalDeuda > 0);
  const caserosList = conStats.filter((x) => x.stats.esCasero);
  const contadoList = conStats.filter((x) => x.cli.etiqueta === "contado");
  const totalFiadoGlobal = redondearMoneda(
    conDeudaList.reduce((acc, x) => acc + x.stats.totalDeuda, 0)
  );

  if (elClientesKpiTotal) elClientesKpiTotal.textContent = String(totalClientes);
  if (elClientesKpiDeudores) {
    elClientesKpiDeudores.textContent = String(conDeudaList.length);
    elClientesKpiDeudores.className = conDeudaList.length > 0 ? "profit-negative" : "profit-positive";
  }
  if (elClientesKpiFiado) {
    elClientesKpiFiado.textContent = formatearPrecio(totalFiadoGlobal);
    elClientesKpiFiado.className = totalFiadoGlobal > 0 ? "profit-negative" : "profit-positive";
  }
  actualizarBadgeClientes();

  // Chips de filtro con toggle al volver a tocar
  if (elClientesSecFiltros) {
    elClientesSecFiltros.innerHTML = "";
    const opciones = [
      { key: "todos", label: `Todos (${totalClientes})`, extra: "" },
      { key: "deuda", label: `Con deuda (${conDeudaList.length})`, extra: conDeudaList.length > 0 ? "chip-alert" : "" },
      { key: "caseros", label: `★ Caseros (${caserosList.length})`, extra: "" },
      ...(contadoList.length > 0
        ? [{ key: "contado", label: `Solo contado (${contadoList.length})`, extra: "" }]
        : [])
    ];
    opciones.forEach((op) => {
      const btn = document.createElement("button");
      btn.type = "button";
      const activo = filtroClientesSec === op.key;
      btn.className = `chip ${op.extra} ${activo ? "active" : ""}`.trim();
      btn.textContent = op.label;
      btn.setAttribute("aria-pressed", String(activo));
      btn.addEventListener("click", () => {
        if (op.key !== "todos" && filtroClientesSec === op.key) {
          filtroClientesSec = "todos";
        } else {
          filtroClientesSec = op.key;
        }
        renderizarSeccionClientes();
      });
      elClientesSecFiltros.appendChild(btn);
    });
  }

  // Filtrar y ordenar
  const q = normalizarBusqueda(elClientesSecBuscar ? elClientesSecBuscar.value : "");
  const orden = elClientesSecOrden ? elClientesSecOrden.value : "deuda";

  const filtrados = conStats
    .filter(({ cli, stats }) => {
      if (filtroClientesSec === "deuda" && stats.totalDeuda <= 0) return false;
      if (filtroClientesSec === "caseros" && !stats.esCasero) return false;
      if (filtroClientesSec === "contado" && cli.etiqueta !== "contado") return false;
      if (!q) return true;
      return (
        normalizarBusqueda(cli.nombre).includes(q) ||
        String(cli.telefono || "").includes(q) ||
        normalizarBusqueda(cli.nota || "").includes(q)
      );
    })
    .sort((a, b) => {
      if (orden === "comprado") {
        if (b.stats.totalComprado !== a.stats.totalComprado) {
          return b.stats.totalComprado - a.stats.totalComprado;
        }
      } else if (orden === "frecuencia") {
        if (b.stats.cantidadCompras !== a.stats.cantidadCompras) {
          return b.stats.cantidadCompras - a.stats.cantidadCompras;
        }
      } else if (orden === "deuda") {
        if (b.stats.totalDeuda !== a.stats.totalDeuda) {
          return b.stats.totalDeuda - a.stats.totalDeuda;
        }
        if (b.stats.totalComprado !== a.stats.totalComprado) {
          return b.stats.totalComprado - a.stats.totalComprado;
        }
      }
      return a.cli.nombre.localeCompare(b.cli.nombre, "es");
    });

  elClientesSeccionLista.innerHTML = "";
  if (filtrados.length === 0) {
    elClientesSeccionLista.innerHTML = `<div class="panel-card"><p class="help-text">${
      totalClientes === 0
        ? "Aún no tienes clientes registrados. Toca <strong>+ Nuevo cliente</strong> o registra una venta/fiado con nombre en <strong>Lista</strong>."
        : "No hay clientes que coincidan con ese filtro o búsqueda."
    }</p></div>`;
    return;
  }

  filtrados.forEach(({ cli, stats }) => {
    const abierto = clienteExpandidoId === cli.id;
    const card = document.createElement("div");
    card.className = `client-acc-card ${abierto ? "is-open" : ""}`;

    // Cabecera tocable (despliega/cierra el cliente)
    const head = document.createElement("div");
    head.className = "client-acc-head";
    head.addEventListener("click", () => {
      clienteExpandidoId = abierto ? null : cli.id;
      renderizarSeccionClientes();
    });

    const info = document.createElement("div");
    info.className = "client-acc-info";

    const titleRow = document.createElement("div");
    titleRow.className = "client-acc-title-row";
    const nameEl = document.createElement("span");
    nameEl.className = "client-acc-name";
    nameEl.textContent = cli.nombre;
    titleRow.appendChild(nameEl);

    const tagPill = crearPillEtiquetaCliente(cli.etiqueta, stats.cantidadCompras >= 3);
    if (tagPill) titleRow.appendChild(tagPill);

    if (stats.superoTope) {
      const topePill = document.createElement("span");
      topePill.className = "expiry-pill is-expired";
      topePill.textContent = `Superó tope ${formatearPrecio(cli.topeFiado)}`;
      titleRow.appendChild(topePill);
    }

    const metrics = document.createElement("div");
    metrics.className = "client-acc-metrics";
    const partes = [
      `${stats.cantidadCompras} ${stats.cantidadCompras === 1 ? "compra" : "compras"}`,
      `Comprado: ${formatearPrecio(stats.totalComprado)}`
    ];
    if (stats.ultimaFecha) {
      partes.push(`Última: ${formatearFechaCorta(stats.ultimaFecha)}`);
    }
    partes.forEach((txt, idx) => {
      const sp = document.createElement("span");
      sp.textContent = idx > 0 ? `· ${txt}` : txt;
      metrics.appendChild(sp);
    });

    info.append(titleRow, metrics);

    const right = document.createElement("div");
    right.className = "client-acc-right";

    const debtPill = document.createElement("span");
    if (stats.totalDeuda > 0) {
      debtPill.className = "expiry-pill is-expired";
      debtPill.textContent = `Debe ${formatearPrecio(stats.totalDeuda)}`;
    } else {
      debtPill.className = "stock-pill stock-ok";
      debtPill.textContent = "Al día";
    }

    const chev = document.createElement("span");
    chev.className = "client-acc-chevron";
    chev.textContent = "▾";

    right.append(debtPill, chev);
    head.append(info, right);
    card.appendChild(head);

    // Cuerpo desplegable
    if (abierto) {
      const body = document.createElement("div");
      body.className = "client-acc-body";

      // Datos extra del cliente
      const extraPartes = [];
      if (cli.telefono) extraPartes.push(`WhatsApp: ${cli.telefono}`);
      if (cli.topeFiado) extraPartes.push(`Tope fiado: ${formatearPrecio(cli.topeFiado)}`);
      if (cli.nota) extraPartes.push(cli.nota);
      if (extraPartes.length > 0) {
        const extraEl = document.createElement("div");
        extraEl.className = "help-text";
        extraEl.textContent = extraPartes.join(" · ");
        body.appendChild(extraEl);
      }

      // Barra de acciones rápidas del cliente (2 filas compactas sin espacio vacío)
      const actionsBar = document.createElement("div");
      actionsBar.className = "client-acc-actions-bar";

      const primaryRow = document.createElement("div");
      primaryRow.className = "client-acc-primary-row";

      const btnUsar = document.createElement("button");
      btnUsar.type = "button";
      btnUsar.className = "btn btn-sm btn-primary";
      btnUsar.textContent = "Usar en Lista";
      btnUsar.addEventListener("click", () => {
        cuentaActiva().cliente = cli.nombre;
        guardarCuentas();
        cambiarVista("lista");
        renderizarListaCuenta();
        mostrarToast(`Cliente seleccionado: ${cli.nombre}`);
      });

      const btnWa = document.createElement("button");
      btnWa.type = "button";
      btnWa.className = "btn btn-sm btn-whatsapp";
      btnWa.textContent = stats.totalDeuda > 0 ? "Cobrar WhatsApp" : "WhatsApp";
      btnWa.addEventListener("click", () => recordarDeudaTotalClienteWhatsApp(cli));

      primaryRow.append(btnUsar, btnWa);

      const secondaryRow = document.createElement("div");
      secondaryRow.className = "client-acc-secondary-row";

      const btnFiadoPasado = document.createElement("button");
      btnFiadoPasado.type = "button";
      btnFiadoPasado.className = "btn btn-sm btn-secondary btn-fiado-pass";
      btnFiadoPasado.textContent = "+ Fiado pasado";
      btnFiadoPasado.addEventListener("click", () => abrirModalFiadoPasado(cli.nombre));

      const rightActs = document.createElement("div");
      rightActs.className = "fiado-actions";

      const btnEdit = document.createElement("button");
      btnEdit.type = "button";
      btnEdit.className = "btn-icon";
      btnEdit.innerHTML = SVG_EDIT;
      btnEdit.title = "Editar cliente";
      btnEdit.addEventListener("click", () => abrirFormClienteSeccion(cli));

      const btnDel = document.createElement("button");
      btnDel.type = "button";
      btnDel.className = "btn-icon delete";
      btnDel.innerHTML = SVG_TRASH;
      btnDel.title = "Eliminar cliente";
      btnDel.addEventListener("click", () => {
        if (
          !confirm(
            `¿Eliminar a "${cli.nombre}" de clientes registrados? (Sus ventas en el historial se mantienen).`
          )
        ) {
          return;
        }
        clientes = clientes.filter((c) => c.id !== cli.id);
        if (clienteExpandidoId === cli.id) clienteExpandidoId = null;
        guardarClientes();
        renderizarSeccionClientes();
        renderizarSugerenciasClientes();
        mostrarToast("Cliente eliminado");
      });

      rightActs.append(btnEdit, btnDel);
      secondaryRow.append(btnFiadoPasado, rightActs);
      actionsBar.append(primaryRow, secondaryRow);
      body.appendChild(actionsBar);

      // Barra de abono / cancelación total si tiene deuda pendiente
      if (stats.pendientes.length > 0) {
        const payBar = document.createElement("div");
        payBar.className = "sale-detail-fiado-bar";
        payBar.style.backgroundColor = "var(--surface)";

        const secAbono = document.createElement("div");
        secAbono.className = "fiado-pay-section";
        const lblAbono = document.createElement("span");
        lblAbono.className = "help-text";
        lblAbono.innerHTML = "<strong>Abonar a cuenta:</strong>";
        const abonoRow = document.createElement("div");
        abonoRow.className = "fiado-abono-row";

        const inputAbono = document.createElement("input");
        inputAbono.type = "number";
        inputAbono.className = "fiado-abono-input";
        inputAbono.min = "0.01";
        inputAbono.max = String(stats.totalDeuda);
        inputAbono.step = "0.10";
        inputAbono.placeholder = `Monto (máx. ${stats.totalDeuda.toFixed(2)})`;
        abonoRow.appendChild(inputAbono);

        ["Efectivo", "Yape", "Plin"].forEach((metodo) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "btn btn-sm btn-secondary";
          b.textContent = metodo;
          b.addEventListener("click", () => {
            const monto = parseFloat(inputAbono.value);
            if (Number.isNaN(monto) || monto <= 0) {
              mostrarToast("Escribe cuánto está abonando");
              inputAbono.focus();
              return;
            }
            abonarFiadosCliente(cli.id, monto, metodo);
          });
          abonoRow.appendChild(b);
        });
        secAbono.append(lblAbono, abonoRow);

        const secTodo = document.createElement("div");
        secTodo.className = "fiado-pay-section fiado-pay-section-sep";
        const lblTodo = document.createElement("span");
        lblTodo.className = "help-text";
        lblTodo.innerHTML = `<strong>O cancelar todo (${stats.pendientes.length} ${
          stats.pendientes.length === 1 ? "fiado" : "fiados"
        } · ${formatearPrecio(stats.totalDeuda)}):</strong>`;
        const todoRow = document.createElement("div");
        todoRow.className = "fiado-actions";

        ["Efectivo", "Yape", "Plin"].forEach((metodo) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "btn btn-sm btn-primary";
          b.textContent = metodo;
          b.addEventListener("click", () => cobrarTodosFiadosCliente(cli.id, metodo));
          todoRow.appendChild(b);
        });
        secTodo.append(lblTodo, todoRow);

        payBar.append(secAbono, secTodo);
        body.appendChild(payBar);
      }

      // Historial de cuentas y compras desplegado
      const ventasWrap = document.createElement("div");
      ventasWrap.className = "sales-list";

      if (stats.ordenadas.length === 0) {
        ventasWrap.innerHTML =
          '<p class="help-text">Todavía no tiene compras ni fiados registrados.</p>';
      } else {
        stats.ordenadas.forEach((v) => {
          const esPend = esVentaFiadoPendiente(v);
          const abonado = totalAbonadoVenta(v);
          const saldo = saldoPendienteVenta(v);

          const row = document.createElement("div");
          row.className = "sale-item is-clickable";
          row.style.backgroundColor = "var(--surface)";
          row.title = "Toca para ver productos y abonos";
          row.addEventListener("click", () => abrirModalDetalleVenta(v.id));

          const left = document.createElement("div");
          const topLine = document.createElement("div");
          const fechaStrong = document.createElement("strong");
          fechaStrong.textContent = `${formatearFechaCorta(v.fecha)} · ${v.hora || ""}`;
          topLine.appendChild(fechaStrong);
          if (esPend) {
            const badge = document.createElement("span");
            badge.className = abonado > 0 ? "expiry-pill is-soon" : "expiry-pill is-expired";
            badge.style.marginLeft = "0.4rem";
            badge.textContent = abonado > 0 ? "Abono parcial" : "Fiado pend.";
            topLine.appendChild(badge);
          }

          const cantItems = Array.isArray(v.items) ? v.items.length : 0;
          const meta = document.createElement("div");
          meta.className = "help-text";
          const estadoTxt = esPend
            ? abonado > 0
              ? `Abonó ${formatearPrecio(abonado)} de ${formatearPrecio(v.total)}`
              : "Pendiente de pago"
            : v.fueFiado && v.pagado
            ? `Fiado pagado (${v.metodoPago})`
            : v.metodoPago;
          meta.textContent = `${estadoTxt} · ${cantItems} ${cantItems === 1 ? "item" : "items"}`;

          const hint = document.createElement("div");
          hint.className = "sale-detail-hint";
          hint.textContent = "Ver productos y abonos →";
          left.append(topLine, meta, hint);

          const rightStack = document.createElement("div");
          rightStack.className = "fiado-saldo-stack";
          const montoMain = document.createElement("strong");
          montoMain.className = esPend ? "profit-negative" : "price-cell";
          montoMain.textContent = formatearPrecio(esPend ? saldo : v.total);
          rightStack.appendChild(montoMain);
          if (esPend && abonado > 0) {
            const montoSub = document.createElement("span");
            montoSub.className = "fiado-saldo-sub";
            montoSub.textContent = `de ${formatearPrecio(v.total)}`;
            rightStack.appendChild(montoSub);
          }

          row.append(left, rightStack);
          ventasWrap.appendChild(row);
        });
      }

      body.appendChild(ventasWrap);
      card.appendChild(body);
    }

    elClientesSeccionLista.appendChild(card);
  });
}

function poblarDatalistProveedores() {
  if (!elDatalistProveedores) return;
  const lista = obtenerProveedoresUnicos(productos);
  elDatalistProveedores.innerHTML = "";
  lista.forEach((prov) => {
    const opt = document.createElement("option");
    opt.value = prov;
    elDatalistProveedores.appendChild(opt);
  });
}

function renderizarTodo() {
  aplicarAjustesUI();
  poblarDatalistProveedores();
  actualizarEstadoRespaldoUI();
  renderizarCatalogo();
  actualizarBadgeClientes();
  if (vistaActual === "resumen") renderizarResumen();
  if (vistaActual === "lista") renderizarListaCuenta();
  if (vistaActual === "clientes") renderizarSeccionClientes();
}

// --- Modal Crear / Editar Producto ---
function actualizarPreviewGanancia() {
  const costo = parseFloat(elInputCosto.value) || 0;
  const venta = parseFloat(elInputVenta.value) || 0;
  const info = formatearGanancia({ precioCosto: costo, precioVenta: venta });
  elPreviewGanancia.innerHTML = `Ganancia estimada: <strong class="${info.clase}">${info.texto}</strong>`;
  sincronizarHeladaEnModal();
}

function sincronizarHeladaEnModal() {
  if (!elGrupoHelada) return;
  const cat =
    elInputCategoria.value === "__nueva__"
      ? elInputCategoriaNueva.value.trim()
      : elInputCategoria.value.trim();
  const rawVal = elInputRecargoHelada.value.trim();
  const tieneCustom = rawVal !== "";
  const esBebida = esCategoriaBebida(cat);

  elGrupoHelada.classList.toggle("hidden", !esBebida && !tieneCustom);

  const venta = parseFloat(elInputVenta.value) || 0;
  const recargoDefault = Number(ajustes.recargoHelada ?? DEFAULT_SETTINGS.recargoHelada);
  const recargo = tieneCustom ? Math.max(0, parseFloat(rawVal) || 0) : esBebida ? recargoDefault : 0;

  if (!tieneCustom && esBebida) {
    elInputRecargoHelada.placeholder = `Automático (+${formatearPrecio(recargoDefault)})`;
  } else {
    elInputRecargoHelada.placeholder = "Ej. 0.20 (alta rotación) o 0.30 (baja)";
  }

  if (elPreviewHelada) {
    if (recargo > 0) {
      elPreviewHelada.textContent = `Precio helada: ${formatearPrecio(
        venta + recargo
      )} (+${formatearPrecio(recargo)} sobre el precio base).`;
    } else {
      elPreviewHelada.textContent = "Sin recargo por helada (mismo precio base).";
    }
  }
}

function aplicarMargenSugerido(porcentaje) {
  const costo = parseFloat(elInputCosto.value);
  if (Number.isNaN(costo) || costo <= 0) {
    mostrarToast("Ingresa primero el precio de costo");
    elInputCosto.focus();
    return;
  }
  elInputVenta.value = (costo * (1 + porcentaje / 100)).toFixed(2);
  actualizarPreviewGanancia();
}

let productoDuplicadoDetectado = null;

function verificarDuplicadoEnModal() {
  if (elInputId.value.trim()) {
    productoDuplicadoDetectado = null;
    elDuplicadoAviso.classList.add("hidden");
    return;
  }
  const nombre = elInputNombre.value.trim();
  const codigo = limpiarCodigo(elInputCodigo.value);
  if (!nombre && !codigo) {
    productoDuplicadoDetectado = null;
    elDuplicadoAviso.classList.add("hidden");
    return;
  }

  const idx = encontrarProductoExistenteIndex(productos, { nombre, codigo });
  if (idx === -1) {
    productoDuplicadoDetectado = null;
    elDuplicadoAviso.classList.add("hidden");
    return;
  }

  const existente = productos[idx];
  productoDuplicadoDetectado = existente;
  const stockTxt =
    existente.stock !== null ? formatearCantidad(existente.stock) : "sin control";
  elDuplicadoTexto.textContent = `Ya existe "${existente.nombre}" · Venta ${formatearPrecio(
    existente.precioVenta
  )} · Stock: ${stockTxt}.`;
  elDuplicadoAviso.classList.remove("hidden");
}

function abrirModalNuevo(codigoInicial = "") {
  elModalTitulo.textContent = "Nuevo producto";
  elForm.reset();
  elInputId.value = "";
  elInputStockMin.value = "5";
  elInputCantMayor.value = "6";
  if (elInputRecargoHelada) elInputRecargoHelada.value = "";
  if (elInputVencimiento) elInputVencimiento.value = "";
  elInputCodigo.value = codigoInicial;
  elInputFavorito.checked = false;
  elInputCategoriaNueva.value = "";
  elInputUnidadNueva.value = "";
  const catDefault =
    filtroActual !== "todas" && !filtroActual.startsWith("__") ? filtroActual : "Abarrotes";
  poblarSelectsProducto(catDefault, "Unidad");
  actualizarPreviewGanancia();
  verificarDuplicadoEnModal();
  elModal.showModal();
  elInputNombre.focus();
}

function abrirModalEditar(producto) {
  elModalTitulo.textContent = "Editar producto";
  elInputId.value = producto.id;
  elInputNombre.value = producto.nombre;
  elInputCategoriaNueva.value = "";
  elInputUnidadNueva.value = "";
  poblarSelectsProducto(producto.categoria, producto.unidad);
  elInputCosto.value = Number(producto.precioCosto).toFixed(2);
  elInputVenta.value = Number(producto.precioVenta).toFixed(2);
  elInputMayor.value = producto.precioMayor !== null ? Number(producto.precioMayor).toFixed(2) : "";
  elInputCantMayor.value = String(producto.cantidadMayor || 6);
  elInputStock.value = producto.stock !== null ? String(producto.stock) : "";
  elInputStockMin.value = String(producto.stockMinimo ?? 5);
  if (elInputRecargoHelada) {
    elInputRecargoHelada.value =
      producto.recargoHelada !== null && producto.recargoHelada !== undefined
        ? Number(producto.recargoHelada).toFixed(2)
        : "";
  }
  if (elInputVencimiento) {
    elInputVencimiento.value = normalizarFechaISO(producto.fechaVencimiento);
  }
  elInputProveedor.value = producto.proveedor || "";
  elInputCodigo.value = producto.codigo || "";
  elInputFavorito.checked = Boolean(producto.favorito);
  actualizarPreviewGanancia();
  verificarDuplicadoEnModal();
  elModal.showModal();
  elInputNombre.focus();
}

function eliminarProducto(id, nombre) {
  const idx = productos.findIndex((p) => p.id === id);
  if (idx === -1) return;
  const eliminado = structuredClone(productos[idx]);
  productos.splice(idx, 1);
  guardarProductos();
  renderizarTodo();
  mostrarToast(`"${nombre}" eliminado`, {
    actionLabel: "Deshacer",
    onAction: () => {
      productos.splice(Math.min(idx, productos.length), 0, eliminado);
      guardarProductos();
      renderizarTodo();
    }
  });
}

function guardarDesdeFormulario(event) {
  event.preventDefault();

  const id = elInputId.value.trim();
  const nombre = elInputNombre.value.trim();
  const categoria =
    elInputCategoria.value === "__nueva__"
      ? elInputCategoriaNueva.value.trim()
      : elInputCategoria.value.trim();
  const unidad =
    elInputUnidad.value === "__nueva__"
      ? elInputUnidadNueva.value.trim()
      : elInputUnidad.value.trim();
  const precioCosto = parseFloat(elInputCosto.value);
  const precioVenta = parseFloat(elInputVenta.value);
  const precioMayor =
    elInputMayor.value.trim() !== "" ? parseFloat(elInputMayor.value) : null;
  const cantidadMayor = parseInt(elInputCantMayor.value, 10) || 6;
  const stock =
    elInputStock.value.trim() !== "" ? parseFloat(elInputStock.value) : null;
  const stockMinimo =
    elInputStockMin.value.trim() !== "" ? parseFloat(elInputStockMin.value) : 5;
  const recargoHelada =
    elInputRecargoHelada && elInputRecargoHelada.value.trim() !== ""
      ? parseFloat(elInputRecargoHelada.value)
      : null;
  const fechaVencimiento = elInputVencimiento
    ? normalizarFechaISO(elInputVencimiento.value)
    : "";
  const proveedor = elInputProveedor.value.trim();
  const codigo = limpiarCodigo(elInputCodigo.value);
  const favorito = elInputFavorito.checked;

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

  const datos = {
    nombre,
    categoria,
    unidad,
    precioCosto,
    precioVenta,
    precioMayor: precioMayor !== null && !Number.isNaN(precioMayor) && precioMayor >= 0 ? precioMayor : null,
    cantidadMayor: cantidadMayor >= 2 ? cantidadMayor : 6,
    stock: stock !== null && !Number.isNaN(stock) && stock >= 0 ? stock : null,
    stockMinimo: !Number.isNaN(stockMinimo) && stockMinimo >= 0 ? stockMinimo : 5,
    recargoHelada:
      recargoHelada !== null && !Number.isNaN(recargoHelada) && recargoHelada >= 0
        ? Number(recargoHelada.toFixed(2))
        : null,
    fechaVencimiento,
    proveedor,
    fechaPrecio: fechaHoyISO(),
    codigo,
    favorito
  };

  if (id) {
    productos = productos.map((p) => (p.id === id ? { ...p, ...datos } : p));
    mostrarToast("Producto actualizado");
  } else {
    const idxExistente = encontrarProductoExistenteIndex(productos, datos);
    if (idxExistente !== -1) {
      const previo = productos[idxExistente];
      const tieneStockNuevo = datos.stock !== null;
      const stockPrevioTxt =
        previo.stock !== null ? formatearCantidad(previo.stock) : "sin control";
      const stockSumado = tieneStockNuevo
        ? Number(((previo.stock ?? 0) + datos.stock).toFixed(3))
        : previo.stock;
      const pregunta = tieneStockNuevo
        ? `Ya existe "${previo.nombre}" (stock actual: ${stockPrevioTxt}).\n\n¿Actualizar este producto y sumar +${formatearCantidad(
            datos.stock
          )} al stock (quedará en ${formatearCantidad(stockSumado)}) en lugar de duplicarlo?`
        : `Ya existe "${previo.nombre}" (stock actual: ${stockPrevioTxt}).\n\n¿Actualizar sus precios y conservar su stock y datos extras en lugar de duplicarlo?`;

      if (!confirm(pregunta)) {
        return;
      }

      productos[idxExistente] = {
        ...previo,
        nombre: datos.nombre,
        categoria: datos.categoria || previo.categoria,
        unidad: datos.unidad || previo.unidad,
        precioCosto: datos.precioCosto,
        precioVenta: datos.precioVenta,
        precioMayor: datos.precioMayor !== null ? datos.precioMayor : previo.precioMayor,
        cantidadMayor: datos.precioMayor !== null ? datos.cantidadMayor : previo.cantidadMayor,
        stock: stockSumado,
        stockMinimo: datos.stock !== null ? datos.stockMinimo : previo.stockMinimo,
        recargoHelada:
          datos.recargoHelada !== null ? datos.recargoHelada : previo.recargoHelada,
        fechaVencimiento: datos.fechaVencimiento || previo.fechaVencimiento,
        proveedor: datos.proveedor || previo.proveedor,
        fechaPrecio: fechaHoyISO(),
        codigo: datos.codigo || previo.codigo,
        favorito: datos.favorito || previo.favorito
      };
      mostrarToast(
        tieneStockNuevo
          ? `Actualizado y sumado +${formatearCantidad(datos.stock)} (stock: ${formatearCantidad(
              stockSumado
            )})`
          : "Producto existente actualizado"
      );
    } else {
      productos.push({ id: generarId(), ...datos });
      mostrarToast("Producto agregado");
    }
  }

  guardarProductos();
  elModal.close();
  renderizarTodo();
}

// --- Modal Edición Rápida ---
function abrirModalRapido(producto) {
  elRapidoId.value = producto.id;
  elRapidoTitulo.textContent = producto.nombre;
  elRapidoCosto.value = Number(producto.precioCosto).toFixed(2);
  elRapidoVenta.value = Number(producto.precioVenta).toFixed(2);
  elRapidoStock.value = producto.stock !== null ? String(producto.stock) : "";
  elRapidoSumarStock.value = "";
  elRapidoStockHint.textContent = "";
  elRapidoStockHint.classList.add("hidden");
  elModalRapido.showModal();
  elRapidoVenta.select();
}

function aplicarRestockRapido(cantidadAgregar) {
  const cant = Number(cantidadAgregar);
  if (Number.isNaN(cant) || cant <= 0) {
    mostrarToast("Ingresa una cantidad válida para sumar");
    elRapidoSumarStock.focus();
    return;
  }

  const teniaValor = elRapidoStock.value.trim() !== "";
  const actual = teniaValor ? parseFloat(elRapidoStock.value) : 0;
  const base = Number.isFinite(actual) && actual >= 0 ? actual : 0;
  const nuevoTotal = Number((base + cant).toFixed(3));

  elRapidoStock.value = String(nuevoTotal);
  elRapidoSumarStock.value = "";
  elRapidoStockHint.textContent = teniaValor
    ? `Restock aplicado: ${formatearCantidad(base)} + ${formatearCantidad(cant)} = ${formatearCantidad(nuevoTotal)}`
    : `Stock inicial asignado: ${formatearCantidad(nuevoTotal)}`;
  elRapidoStockHint.classList.remove("hidden");
}

function guardarEdicionRapida(event) {
  event.preventDefault();
  const id = elRapidoId.value;
  const costo = parseFloat(elRapidoCosto.value);
  const venta = parseFloat(elRapidoVenta.value);
  const stock =
    elRapidoStock.value.trim() !== "" ? parseFloat(elRapidoStock.value) : null;

  if (Number.isNaN(costo) || costo < 0 || Number.isNaN(venta) || venta < 0) return;

  productos = productos.map((p) =>
    p.id === id
      ? {
          ...p,
          precioCosto: costo,
          precioVenta: venta,
          fechaPrecio:
            p.precioCosto !== costo || p.precioVenta !== venta ? fechaHoyISO() : p.fechaPrecio,
          stock: stock !== null && !Number.isNaN(stock) && stock >= 0 ? stock : null
        }
      : p
  );
  guardarProductos();
  elModalRapido.close();
  renderizarTodo();
  mostrarToast("Precio / stock actualizado");
}

// --- Modal Actualización en Lote ---
function actualizarPreviewLote() {
  const cat = elLoteCategoria.value;
  const val = parseFloat(elLoteValor.value);
  const afectados = productos.filter((p) => cat === "todas" || p.categoria === cat);

  if (Number.isNaN(val) || val === 0) {
    elLotePreview.textContent = `Afectará a ${afectados.length} producto(s). Ingresa un valor positivo para subir o negativo para bajar.`;
    return;
  }

  const tipoTxt = elLoteTipo.value === "pct" ? `${val > 0 ? "+" : ""}${val}%` : `${val > 0 ? "+" : ""}${formatearPrecio(val)}`;
  elLotePreview.innerHTML = `Se ajustarán <strong>${afectados.length} producto(s)</strong> en <strong>${tipoTxt}</strong>.`;
}

function abrirModalLote() {
  elFormLote.reset();
  elLoteRedondeo.value = "0.10";
  actualizarPreviewLote();
  elModalLote.showModal();
  elLoteValor.focus();
}

function aplicarAjusteLote(event) {
  event.preventDefault();
  const cat = elLoteCategoria.value;
  const campo = elLoteCampo.value;
  const tipo = elLoteTipo.value;
  const val = parseFloat(elLoteValor.value);
  const paso = parseFloat(elLoteRedondeo.value) || 0.01;

  if (Number.isNaN(val) || val === 0) return;

  const ajustar = (precio) => {
    const nuevo = tipo === "pct" ? precio * (1 + val / 100) : precio + val;
    return Number(redondearA(Math.max(0, nuevo), paso).toFixed(2));
  };

  let count = 0;
  productos = productos.map((p) => {
    if (cat !== "todas" && p.categoria !== cat) return p;
    count++;
    return {
      ...p,
      precioCosto: campo === "costo" || campo === "ambos" ? ajustar(p.precioCosto) : p.precioCosto,
      precioVenta: campo === "venta" || campo === "ambos" ? ajustar(p.precioVenta) : p.precioVenta
    };
  });

  guardarProductos();
  elModalLote.close();
  renderizarTodo();
  mostrarToast(`Se actualizaron ${count} producto(s)`);
}

// --- Escáner de Código de Barras ---
function detenerScanner() {
  if (scannerRafId) {
    cancelAnimationFrame(scannerRafId);
    scannerRafId = null;
  }
  if (scannerStream) {
    scannerStream.getTracks().forEach((t) => t.stop());
    scannerStream = null;
  }
  elScannerVideo.srcObject = null;
}

function completarEscaneo(codigo) {
  const limpio = String(codigo || "").trim();
  if (!limpio) return;
  const cb = scannerCallback;
  detenerScanner();
  elModalScanner.close();
  if (cb) cb(limpio);
}

async function abrirScanner(callback) {
  scannerCallback = callback;
  elScannerManualInput.value = "";
  elScannerEstado.textContent = "Iniciando cámara...";
  elModalScanner.showModal();

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    elScannerEstado.textContent = "Este navegador no permite acceso a cámara. Escribe el código abajo.";
    return;
  }

  try {
    scannerStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "environment" } },
      audio: false
    });
    elScannerVideo.srcObject = scannerStream;
    await elScannerVideo.play();

    if ("BarcodeDetector" in window) {
      const detector = new window.BarcodeDetector({
        formats: ["ean_13", "ean_8", "upc_a", "upc_e", "code_128", "code_39", "qr_code"]
      });
      elScannerEstado.textContent = "Apunta la cámara al código de barras...";

      const escanearFrame = async () => {
        if (!scannerStream) return;
        try {
          const codigos = await detector.detect(elScannerVideo);
          if (codigos && codigos.length > 0 && codigos[0].rawValue) {
            completarEscaneo(codigos[0].rawValue);
            return;
          }
        } catch (err) {}
        scannerRafId = requestAnimationFrame(escanearFrame);
      };
      scannerRafId = requestAnimationFrame(escanearFrame);
    } else {
      elScannerEstado.textContent =
        "Cámara activa, pero este navegador no tiene lectura automática (usa Chrome en Android o escribe el código abajo).";
    }
  } catch (err) {
    elScannerEstado.textContent =
      "No se pudo acceder a la cámara (permiso denegado o sin cámara). Escribe el código abajo.";
  }
}

function escanearEnCatalogo() {
  abrirScanner((codigo) => {
    const encontrado = productos.find(
      (p) => p.codigo && p.codigo.toLowerCase() === codigo.toLowerCase()
    );
    if (encontrado) {
      elBusqueda.value = codigo;
      filtroActual = "todas";
      renderizarCatalogo();
      mostrarToast(`Encontrado: ${encontrado.nombre}`);
    } else if (confirm(`No existe ningún producto con código "${codigo}". ¿Deseas crearlo ahora?`)) {
      abrirModalNuevo(codigo);
    }
  });
}

function escanearEnLista() {
  abrirScanner((codigo) => {
    const encontrado = productos.find(
      (p) => p.codigo && p.codigo.toLowerCase() === codigo.toLowerCase()
    );
    if (encontrado) {
      agregarProductoACuenta(encontrado);
    } else {
      mostrarToast(`Código ${codigo} no registrado en el catálogo`);
    }
  });
}

// --- Mantenimiento ---
function restaurarEjemplos() {
  if (!confirm("¿Restaurar la lista original de productos de ejemplo?")) return;
  productos = structuredClone(PRODUCTOS_EJEMPLO);
  guardarProductos();
  renderizarTodo();
  mostrarToast("Lista de ejemplo restaurada");
}

function vaciarCatalogo() {
  if (productos.length === 0) {
    mostrarToast("El catálogo ya está vacío");
    return;
  }
  if (!confirm("¿Eliminar TODOS los productos del catálogo? Esta acción no se puede deshacer.")) {
    return;
  }
  productos = [];
  guardarProductos();
  renderizarTodo();
  mostrarToast("Catálogo vaciado");
}

// --- WhatsApp Catálogo Público ---
function construirTextoListaPublica(lista) {
  const nombre = ajustes.nombreTienda ? `${ajustes.nombreTienda} — ` : "";
  const titulo =
    filtroActual === "todas" || filtroActual.startsWith("__")
      ? `*${nombre}Lista de Precios*`
      : `*${nombre}Lista de Precios (${filtroActual})*`;

  const lineas = lista.map((p) => {
    const extraMayor =
      p.precioMayor !== null
        ? ` (Mayor ≥${p.cantidadMayor}: ${formatearPrecio(p.precioMayor)})`
        : "";
    const recargo = obtenerRecargoHelada(p);
    const extraHelada =
      recargo > 0 ? ` · Helada: ${formatearPrecio(p.precioVenta + recargo)}` : "";
    return `• ${p.nombre} (${p.unidad}): *${formatearPrecio(p.precioVenta)}*${extraHelada}${extraMayor}`;
  });
  return `${titulo}\n\n${lineas.join("\n")}`;
}

function compartirListaWhatsApp() {
  const filtrados = obtenerProductosFiltrados();
  if (filtrados.length === 0) {
    mostrarToast("No hay productos para compartir");
    return;
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(construirTextoListaPublica(filtrados))}`, "_blank", "noopener");
}

function compartirProductoWhatsApp(producto) {
  const recargo = obtenerRecargoHelada(producto);
  const lineaHelada =
    recargo > 0 ? `\nHelada: *${formatearPrecio(producto.precioVenta + recargo)}*` : "";
  const texto = `*${producto.nombre}* (${producto.unidad})\nPrecio: *${formatearPrecio(producto.precioVenta)}*${lineaHelada}`;
  window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, "_blank", "noopener");
}

async function copiarListaPublica() {
  if (productos.length === 0) {
    mostrarToast("No hay productos para copiar");
    return;
  }
  const texto = construirTextoListaPublica(productos);
  try {
    await navigator.clipboard.writeText(texto);
    mostrarToast("Catálogo copiado al portapapeles");
  } catch (err) {
    window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, "_blank", "noopener");
  }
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

  if (texto.includes(",") && !texto.includes(".")) {
    texto = texto.replace(",", ".");
  } else if (texto.includes(",") && texto.includes(".")) {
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

function inferirCategoria(nombre) {
  const n = normalizarBusqueda(nombre);
  if (/(paneton|pan de molde|queque|bizcocho|tostada|bimbo|empanada|torta|alfajor|chancay|ciabatta|pan frances|\bpan\b|petipan|cachito|coliza|budin|pionono|todinno)/.test(n)) {
    return "Panadería";
  }
  if (/(uva|manzana|platano|banana|papa|camote|yuca|cebolla|tomate|limon|ajo|zanahoria|palta|aguacate|naranja|mandarina|fresa|pera|durazno|mango|papaya|pina|sandia|melon|maracuya|chirimoya|lucuma|granadilla|tuna|arandano|kiwi|lechuga|espinaca|apio|poro|culantro|perejil|brocoli|coliflor|pepino|zapallo|choclo|arveja|habas|vainita|pimiento|rocoto|aji amarillo|kion|jengibre|beterraga|nabo|rabanito|repollo|\bcol\b|caigua|berenjena|acelga|hierba buena|huacatay|albahaca|olluco|fruta|verdura)/.test(n)) {
    return "Frutas y verduras";
  }
  if (/(pollo|pechuga|pierna|encuentro|alita|menudencia|molleja|higado|sangrecita|mondongo|bofe|carne|bistec|lomo|molida|\bres\b|chancho|cerdo|chuleta|costilla|pescado|bonito|jurel|perico|trucha|caballa|tilapia|merluza|pota|camaron|langostino|pavo|gallina|cuy)/.test(n)) {
    return "Carnes y pollos";
  }
  if (/(jamonada|jamon|salchicha|hot dog|hotdog|chorizo|mortadela|tocino|pate|queso de chancho|chicharron de prensa|morcilla|cabanossi|salame|salami|embutido|fiambre|braedt|otto kunz|segoviana|cerdena|san fernando.*(?:hot|jamon|salch))/.test(n)) {
    return "Embutidos";
  }
  if (/(helado|copa k bana|peziduri|frio rico|buenhumor|sin parar|trika|artika|donofrio|chupete|marciano|hielo)/.test(n)) {
    return "Helados";
  }
  if (/(cerveza|pilsen|cristal|cusquena|heineken|corona|budweiser|brahma|stella artois|arequipena|vino|tabernero|queirolo|intipalka|ocucaje|sangria|pisco|porton|ron|cartavio|flor de cana|vodka|absolut|russkaya|whisky|whiskey|red label|black label|old times|chilcano|mikes|four loko|smirnoff|licor|espumante|champagne)/.test(n)) {
    return "Licores";
  }
  if (/(coca cola|cocacola|inca kola|inka kola|incakola|san luis|san mateo|san carlos|cielo|\bloa\b|socosani|powerade|frugos|del valle|gaseosa|agua|jugo|sporade|gatorade|fanta|sprite|pepsi|7up|cifrut|pulp|tampico|red bull|volt|monster|bebida|nectar|te helado|free tea|concordia|guarana|big cola|\boro\b|\bkr\b|kola real|watts|schweppes|canada dry|evervess|crush|maltin|chicha morada|gloria.*(?:jugo|shake))/.test(n)) {
    return "Bebidas";
  }
  if (/(leche|yogurt|yogur|milkito|yoleit|battimix|queso|mozzarella|ricotta|edam|parmesano|mantequilla|margarina|sello de oro|dorina|manty|la danesa|huevo|huevos|gloria|laive|pura vida|bonle|vigor|danlac|crema de leche|leche condensada|manjar blanco|manjarblanco)/.test(n)) {
    return "Lácteos";
  }
  if (/(panal|panales|huggies|pampers|babysec|panito.*humedo|toallita.*humeda|formula|\bnan\b|enfagrow|similac|pediasure|cerelac|nestum|colado|biberon|chupon|talco.*bebe)/.test(n)) {
    return "Bebés";
  }
  if (/(ricocan|ricocat|mimaskot|canbo|pedigree|whiskas|friskies|dog chow|cat chow|pro plan|comida.*perro|comida.*gato|arena.*gato|croqueta|mascota)/.test(n)) {
    return "Mascotas";
  }
  if (/(detergente|ariel|\bace\b|bolivar|opal|marsella|patito|magia blanca|lejia|clorox|cloro|sapolio|lavavajilla|lava\s*vajilla|\bvajilla\b|lavaplatos|ayudin|\bcif\b|suavizante|downy|suavitel|quitamanchas|vanish|desinfectante|poett|pinosol|mr musculo|harpic|pato purific|jabon.*ropa|limpia|escoba|trapeador|recogedor|balde|esponja|scotch brite|pano|bolsa.*basura|ambientador|insecticida|baygon|raid|betun|cera)/.test(n)) {
    return "Limpieza";
  }
  if (/(shampoo|champu|acondicionador|pantene|head.*shoulders|\bh s\b|elvive|savital|tio nacho|konzil|garnier|pasta dental|crema dental|colgate|kolynos|dento|oral b|sensodyne|enjuague bucal|listerine|cepillo|desodorante|rexona|axe|old spice|speed stick|papel higienico|papel toalla|elite|suave|noble|paracas|scott|toalla higienica|nosotras|kotex|always|carefree|protector.*diario|jabon|protex|palmolive|camay|heno de pravia|dove|nivea|sedal|prestobarba|gillette|schick|rasuradora|crema.*cuerpo|bloqueador|talco|hisopo|cotonete|algodon|alcohol|curita|repelente|\boff\b)/.test(n)) {
    return "Aseo personal";
  }
  if (/(galleta|papa.*lays|lays|pringles|doritos|chizito|cheese tris|cheetos|cuates|tortees|tor tees|takis|rikitok|piqueo|chifle|inkachips|karinto|mani|canchita|sublime|triangulo|princesa|beso de moza|canonazo|cua cua|cuacua|chocolate|caramelo|fruna|ambrosoli|halls|mentos|chicle|trident|clorets|bubbaloo|gomita|chupetin|snack|wafer|oreo|casino|morochas|charada|rellenitas|glacitas|picaras|coronita|soda|chocosoda|chips ahoy|club social|ritz|kraker|vainilla field|field|san jorge|margarita|tentacion|bon o bon|chocman|turron|dona pepa)/.test(n)) {
    return "Snacks y golosinas";
  }
  if (/(\bsal\b|sal marina|sal de mesa|emsal|pimienta|comino|oregano|palillo|achiote|canela|clavo de olor|sazonador|ajinomoto|sibarita|dona gusta|maggi|knorr|cubito|vinagre|sillao|salsa.*soya|mostaza|ketchup|mayonesa|alacena|huancaina|tari|uchi|aji.*molido|aji panca|aji especial|aderezo)/.test(n)) {
    return "Condimentos";
  }
  if (/(vaso.*descart|plato.*descart|cuchara.*descart|tenedor.*descart|vaso.*plastico|plato.*plastico|taper|tecnopor|servilleta|papel aluminio|papel manteca|film|bolsa.*polietileno|bolsa.*chequera|bolsa.*camiseta|sorbete|mondadiente|palito|descartable)/.test(n)) {
    return "Descartables";
  }
  if (/(cuaderno|lapicero|lapiz|borrador|tajador|goma|silicona|cinta|hoja.*bond|cartulina|plumon|color|regla|tijera|folder|papelote|corrector|resaltador|tempera|plastilina|faber castell|artesko|standford|pilot|\bbic\b|utiles)/.test(n)) {
    return "Librería";
  }
  if (/(arroz|costeno|paisana|faraon|azucar|stevia|aceite|primor|\bcil\b|cocinero|capri|friol|sao|fideo|tallarin|spaghetti|espagueti|macarron|codito|canuto|don vittorio|molitalia|nicolini|anita|lavaggi|alianza|atun|campomar|florida|fanny|conserva|filete|grated|sardina|menestra|lenteja|frejol|frijol|garbanzo|pallar|quinua|trigo|mote|harina|blanca flor|maicena|chuno|semola|salsa|pomarola|tuco|sopa|maruchan|ajino|avena|3 ositos|tres ositos|quaker|cereal|angel|zucaritas|corn flakes|chocapic|granola|mermelada|miel|cocoa|winter|milo|nesquik|cafe|nescafe|altomayo|kirma|eccos|monaco|\bte\b|manzanilla|anis|infusion|mccolins|mc colins|hornins|herbi|gelatina|flan|mazamorra|pudin|universal|royal|negrita|levadura|polvo de hornear|aceituna|pasas|fosforo|vela|pila|duracell|energizer)/.test(n)) {
    return "Abarrotes";
  }
  return "Otros";
}

function inferirUnidad(nombre) {
  const n = normalizarEncabezado(nombre);
  if (/\b(pet|vr|pfm|botella|bot)\b/.test(n)) return "Botella";
  if (/\b(tba|tetra|caja)\b/.test(n)) return "Caja";
  if (/\b(lata)\b/.test(n)) return "Lata";
  if (/\b(kg|kilo)\b/.test(n)) return "Kg";
  return "Unidad";
}

function detectarMapaColumnas(fila) {
  const headers = fila.map(normalizarEncabezado);
  const mapa = {
    nombre: -1,
    categoria: -1,
    unidad: -1,
    costo: -1,
    venta: -1,
    mayor: -1,
    stock: -1,
    codigo: -1,
    proveedor: -1,
    fecha: -1,
    vencimiento: -1
  };

  headers.forEach((h, idx) => {
    if (mapa.nombre === -1 && /(producto|nombre|descripcion|item|articulo)/.test(h)) {
      mapa.nombre = idx;
    } else if (mapa.categoria === -1 && /(categoria|rubro|tipo|grupo)/.test(h)) {
      mapa.categoria = idx;
    } else if (mapa.unidad === -1 && /(unidad|medida|presentacion|envase)/.test(h)) {
      mapa.unidad = idx;
    } else if (mapa.mayor === -1 && /(mayor|mayorista|docena)/.test(h)) {
      mapa.mayor = idx;
    } else if (mapa.costo === -1 && /(costo|compra)/.test(h)) {
      mapa.costo = idx;
    } else if (mapa.venta === -1 && /(venta|publico|pvp|precio)/.test(h)) {
      mapa.venta = idx;
    } else if (mapa.stock === -1 && /(stock|inventario|existencia|cantidad)/.test(h)) {
      mapa.stock = idx;
    } else if (mapa.codigo === -1 && /(codigo|barra|sku|ean)/.test(h)) {
      mapa.codigo = idx;
    } else if (mapa.proveedor === -1 && /(proveedor|distribuidor|distribuidora|marca)/.test(h)) {
      mapa.proveedor = idx;
    } else if (mapa.vencimiento === -1 && /(vencimiento|caducidad|expira|vence)/.test(h)) {
      mapa.vencimiento = idx;
    } else if (mapa.fecha === -1 && /(fecha|date)/.test(h)) {
      mapa.fecha = idx;
    }
  });

  const esEncabezado =
    mapa.nombre !== -1 || mapa.costo !== -1 || mapa.venta !== -1 || mapa.categoria !== -1;

  return { esEncabezado, mapa };
}

function convertirFilasAProductos(filas) {
  if (!Array.isArray(filas) || filas.length === 0) return [];

  const filasLimpias = filas
    .map((f) =>
      Array.isArray(f)
        ? f.map((c) => (c === null || c === undefined ? "" : String(c).trim()))
        : []
    )
    .filter((f) => f.some((c) => c !== ""));

  if (filasLimpias.length === 0) return [];

  const { esEncabezado, mapa } = detectarMapaColumnas(filasLimpias[0]);
  const datos = esEncabezado ? filasLimpias.slice(1) : filasLimpias;
  const resultado = [];

  for (const fila of datos) {
    let nombre = "";
    let categoria = "";
    let unidad = "";
    let precioCosto = 0;
    let precioVenta = NaN;
    let precioMayor = null;
    let stock = null;
    let codigo = "";
    let proveedor = "";
    let fechaPrecio = "";
    let fechaVencimiento = "";

    if (esEncabezado) {
      nombre = mapa.nombre !== -1 ? fila[mapa.nombre] || "" : fila[0] || "";
      categoria = mapa.categoria !== -1 && fila[mapa.categoria] ? fila[mapa.categoria] : "";
      unidad = mapa.unidad !== -1 && fila[mapa.unidad] ? fila[mapa.unidad] : "";
      const costoRaw = mapa.costo !== -1 ? limpiarNumero(fila[mapa.costo]) : 0;
      const ventaRaw = mapa.venta !== -1 ? limpiarNumero(fila[mapa.venta]) : NaN;
      const mayorRaw = mapa.mayor !== -1 ? limpiarNumero(fila[mapa.mayor]) : NaN;
      const stockRaw = mapa.stock !== -1 ? limpiarNumero(fila[mapa.stock]) : NaN;
      precioCosto = Number.isNaN(costoRaw) ? 0 : costoRaw;
      precioVenta = Number.isNaN(ventaRaw) ? precioCosto : ventaRaw;
      precioMayor = Number.isNaN(mayorRaw) ? null : mayorRaw;
      stock = Number.isNaN(stockRaw) ? null : stockRaw;
      codigo = mapa.codigo !== -1 ? limpiarCodigo(fila[mapa.codigo]) : "";
      proveedor = mapa.proveedor !== -1 ? String(fila[mapa.proveedor] || "").trim() : "";
      fechaPrecio = mapa.fecha !== -1 ? String(fila[mapa.fecha] || "").trim() : "";
      fechaVencimiento =
        mapa.vencimiento !== -1 ? normalizarFechaISO(fila[mapa.vencimiento]) : "";
    } else if (fila.length >= 5) {
      nombre = fila[0];
      categoria = fila[1] || "";
      unidad = fila[2] || "";
      precioCosto = limpiarNumero(fila[3]);
      precioVenta = limpiarNumero(fila[4]);
    } else if (fila.length === 4) {
      nombre = fila[0];
      categoria = fila[1] || "";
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
    if (!categoria) categoria = inferirCategoria(nombre);
    if (!unidad) unidad = inferirUnidad(nombre);

    resultado.push(
      normalizarProducto({
        nombre,
        categoria,
        unidad,
        precioCosto,
        precioVenta,
        precioMayor,
        stock,
        fechaVencimiento,
        proveedor,
        fechaPrecio,
        codigo
      })
    );
  }

  return resultado;
}

function encontrarProductoExistenteIndex(listaActual, entrante) {
  const claveEntrante = normalizarBusqueda(entrante.nombre);
  return listaActual.findIndex(
    (p) =>
      (entrante.codigo && p.codigo && p.codigo.toLowerCase() === entrante.codigo.toLowerCase()) ||
      (claveEntrante && normalizarBusqueda(p.nombre) === claveEntrante)
  );
}

function actualizarVisibilidadModoStock() {
  if (!elGrupoModoStock) return;
  elGrupoModoStock.classList.toggle("hidden", elModoImportar.value !== "actualizar");
}

function renderizarAlertasCostoImportacion(lista, modo) {
  if (!elImportCostAlerts) return;
  elImportCostAlerts.innerHTML = "";
  if (modo !== "actualizar" || lista.length === 0) {
    elImportCostAlerts.classList.add("hidden");
    return;
  }

  const subidas = [];
  let bajadas = 0;
  const vistos = new Set();

  lista.forEach((entrante) => {
    const idx = encontrarProductoExistenteIndex(productos, entrante);
    if (idx === -1) return;
    const previo = productos[idx];
    if (vistos.has(previo.id)) return;
    vistos.add(previo.id);

    if (previo.precioCosto > 0 && entrante.precioCosto > previo.precioCosto + 0.005) {
      const diff = entrante.precioCosto - previo.precioCosto;
      const pct = (diff / previo.precioCosto) * 100;
      const margenNuevo =
        entrante.precioCosto > 0
          ? ((entrante.precioVenta - entrante.precioCosto) / entrante.precioCosto) * 100
          : 0;
      const sugerido =
        margenNuevo < ajustes.margenAlerta
          ? Math.ceil((entrante.precioCosto * (1 + ajustes.margenAlerta / 100)) * 10) / 10
          : null;
      subidas.push({
        nombre: previo.nombre,
        costoAntes: previo.precioCosto,
        costoAhora: entrante.precioCosto,
        pct,
        ventaNueva: entrante.precioVenta,
        margenNuevo,
        sugerido
      });
    } else if (previo.precioCosto > 0 && entrante.precioCosto < previo.precioCosto - 0.005) {
      bajadas++;
    }
  });

  if (subidas.length === 0) {
    elImportCostAlerts.classList.add("hidden");
    return;
  }

  subidas.sort((a, b) => b.pct - a.pct);

  const title = document.createElement("div");
  title.className = "cost-alerts-title";
  title.textContent = `Alerta de costos: ${subidas.length} producto(s) subieron respecto a tu precio anterior`;
  elImportCostAlerts.appendChild(title);

  const listEl = document.createElement("div");
  listEl.className = "cost-alerts-list";

  subidas.forEach((s) => {
    const row = document.createElement("div");
    row.className = "cost-alert-row";

    const left = document.createElement("div");
    const name = document.createElement("strong");
    name.textContent = s.nombre;
    const sub = document.createElement("div");
    sub.className = "cost-alert-sub";
    const sugTxt =
      s.sugerido !== null
        ? ` · Margen ${s.margenNuevo.toFixed(0)}% (sug. ${formatearPrecio(s.sugerido)})`
        : ` · Venta ${formatearPrecio(s.ventaNueva)}`;
    sub.textContent = `Costo: ${formatearPrecio(s.costoAntes)} → ${formatearPrecio(
      s.costoAhora
    )}${sugTxt}`;
    left.append(name, sub);

    const pctEl = document.createElement("strong");
    pctEl.className = "profit-negative";
    pctEl.textContent = `+${s.pct.toFixed(0)}%`;

    row.append(left, pctEl);
    listEl.appendChild(row);
  });

  elImportCostAlerts.appendChild(listEl);

  if (bajadas > 0) {
    const dropEl = document.createElement("div");
    dropEl.className = "cost-alerts-drop";
    dropEl.textContent = `Además, ${bajadas} producto(s) bajaron de costo en esta boleta.`;
    elImportCostAlerts.appendChild(dropEl);
  }

  elImportCostAlerts.classList.remove("hidden");
}

const PALABRAS_RELLENO_STOCK = new Set([
  "stock",
  "de",
  "del",
  "el",
  "la",
  "los",
  "las",
  "un",
  "una",
  "unos",
  "unas",
  "unid",
  "unidad",
  "unidades",
  "und",
  "unds",
  "botella",
  "botellas",
  "lata",
  "latas",
  "caja",
  "cajas",
  "paquete",
  "paquetes",
  "bolsa",
  "bolsas",
  "kg",
  "kilo",
  "kilos",
  "en",
  "al",
  "para",
  "por",
  "a",
  "x"
]);

function limpiarConsultaStockNota(texto) {
  const norm = normalizarBusqueda(texto);
  const tokens = norm.split(" ").filter((t) => t && !PALABRAS_RELLENO_STOCK.has(t));
  return tokens.join(" ");
}

function coincideTokenConProducto(token, textoNorm, textoCompacto, palabras) {
  const variantes = [token];
  if (/^\d+\.\d+$/.test(token)) {
    variantes.push(token.replace(/\./g, ""));
  }
  return variantes.some((v) => {
    if (textoNorm.includes(v) || textoCompacto.includes(v)) return true;
    if (v.length >= 4 && !/^\d/.test(v)) {
      return palabras.some((w) => w.length >= 4 && estaADistanciaUno(v, w));
    }
    return false;
  });
}

function buscarCoincidenciasStockNota(consultaRaw) {
  const limpia = limpiarConsultaStockNota(consultaRaw);
  const consulta = limpia || normalizarBusqueda(consultaRaw);
  if (!consulta) return [];

  const tokens = consulta.split(" ").filter(Boolean);
  if (tokens.length === 0) return [];

  const puntuados = [];
  productos.forEach((p) => {
    const nombreNorm = normalizarBusqueda(p.nombre);
    const textoNorm = normalizarBusqueda(
      `${p.nombre} ${p.categoria} ${p.unidad} ${p.proveedor || ""} ${p.codigo || ""}`
    );
    const textoCompacto = textoNorm.replace(/\s+/g, "");
    const palabras = textoNorm.split(" ").filter(Boolean);

    let aciertos = 0;
    let aciertosEnNombre = 0;
    const nombreCompacto = nombreNorm.replace(/\s+/g, "");
    const palabrasNombre = nombreNorm.split(" ").filter(Boolean);

    tokens.forEach((tk) => {
      if (coincideTokenConProducto(tk, textoNorm, textoCompacto, palabras)) {
        aciertos++;
        if (coincideTokenConProducto(tk, nombreNorm, nombreCompacto, palabrasNombre)) {
          aciertosEnNombre++;
        }
      }
    });

    if (aciertos === tokens.length) {
      let score = 100 + aciertosEnNombre * 10;
      if (nombreNorm === consulta) score += 200;
      else if (nombreNorm.includes(consulta)) score += 50;
      puntuados.push({ p, score });
    } else if (tokens.length >= 2 && aciertos >= Math.ceil(tokens.length * 0.6)) {
      puntuados.push({ p, score: aciertos * 20 + aciertosEnNombre * 5 });
    }
  });

  puntuados.sort((a, b) => b.score - a.score || a.p.nombre.localeCompare(b.p.nombre, "es"));
  const exactos = puntuados.filter((x) => x.score >= 100);
  const lista = (exactos.length > 0 ? exactos : puntuados).slice(0, 12).map((x) => x.p);
  return lista;
}

function parsearLineaStockNota(linea) {
  const limpia = String(linea || "").trim();
  if (!limpia) return null;

  // Formato prefijo: +29 stock de LOA | -10 agua loa 6.25 | =15 coca 3l
  let m = limpia.match(/^([+\-=])\s*(\d+(?:[.,]\d+)?)\s+(.+)$/);
  if (m) {
    const operacion = m[1];
    const cantidad = parseFloat(m[2].replace(",", "."));
    const consulta = m[3].trim();
    if (!Number.isNaN(cantidad) && cantidad >= 0 && (operacion === "=" || cantidad > 0) && consulta) {
      return { operacion, cantidad, consulta, lineaOriginal: limpia };
    }
  }

  // Formato sufijo: agua loa 625 +29 | coca 3l -5 | leche =24
  m = limpia.match(/^(.+?)\s+([+\-=])\s*(\d+(?:[.,]\d+)?)$/);
  if (m) {
    const consulta = m[1].trim();
    const operacion = m[2];
    const cantidad = parseFloat(m[3].replace(",", "."));
    if (!Number.isNaN(cantidad) && cantidad >= 0 && (operacion === "=" || cantidad > 0) && consulta) {
      return { operacion, cantidad, consulta, lineaOriginal: limpia };
    }
  }

  return null;
}

function parsearNotasStock(texto) {
  const lineas = String(texto || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lineas.length === 0) return [];

  const parsed = [];
  for (const linea of lineas) {
    const item = parsearLineaStockNota(linea);
    if (!item) return []; // Si alguna línea no es comando de stock, dejar que pase a CSV/notas normales
    const candidatos = buscarCoincidenciasStockNota(item.consulta);
    parsed.push({
      id: generarId(),
      ...item,
      candidatos,
      productoIdSeleccionado: candidatos.length > 0 ? candidatos[0].id : ""
    });
  }
  return parsed;
}

function renderizarPreviewAjustesStock() {
  if (!elImportStockPreview) return;

  if (ajustesStockPendientes.length === 0) {
    elImportStockPreview.classList.add("hidden");
    elImportStockPreview.innerHTML = "";
    elBtnConfirmarImportar.textContent = "Importar productos";
    elBtnConfirmarImportar.disabled = true;
    return;
  }

  // Calcular stock acumulado línea por línea para vista previa precisa
  const stockSimulado = new Map();
  productos.forEach((p) => {
    stockSimulado.set(p.id, p.stock);
  });

  const validos = ajustesStockPendientes.filter((a) => a.productoIdSeleccionado).length;
  const sinMatch = ajustesStockPendientes.length - validos;

  elImportStockPreview.innerHTML = "";

  const head = document.createElement("div");
  head.className = "stock-notes-head";
  const headTitle = document.createElement("span");
  headTitle.textContent = `Ajuste rápido de stock (${validos} de ${ajustesStockPendientes.length} listo${
    validos === 1 ? "" : "s"
  })`;
  head.appendChild(headTitle);
  if (sinMatch > 0) {
    const warn = document.createElement("span");
    warn.className = "profit-negative";
    warn.textContent = `${sinMatch} sin coincidencia`;
    head.appendChild(warn);
  }
  elImportStockPreview.appendChild(head);

  const listEl = document.createElement("div");
  listEl.className = "stock-notes-list";

  const catalogoOrdenado = [...productos].sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));

  ajustesStockPendientes.forEach((aj) => {
    const prod = aj.productoIdSeleccionado
      ? productos.find((p) => p.id === aj.productoIdSeleccionado)
      : null;

    const row = document.createElement("div");
    row.className = `stock-note-row ${prod ? "" : "is-unmatched"}`.trim();

    const top = document.createElement("div");
    top.className = "stock-note-top";

    const left = document.createElement("div");
    left.className = "stock-note-left";

    const opPill = document.createElement("span");
    const opClase = aj.operacion === "+" ? "op-add" : aj.operacion === "-" ? "op-sub" : "op-set";
    opPill.className = `stock-op-pill ${opClase}`;
    opPill.textContent = `${aj.operacion}${formatearCantidad(aj.cantidad)}`;

    const labelEl = document.createElement("strong");
    labelEl.style.fontSize = "0.84rem";
    labelEl.textContent = prod ? prod.nombre : `No encontrado: "${aj.consulta}"`;
    left.append(opPill, labelEl);

    const mathEl = document.createElement("span");
    mathEl.className = "stock-note-math";
    if (prod) {
      const stockAntes = stockSimulado.get(prod.id);
      const base = stockAntes !== null && stockAntes !== undefined ? stockAntes : 0;
      let stockDespues = base;
      if (aj.operacion === "+") {
        stockDespues = Number((base + aj.cantidad).toFixed(3));
      } else if (aj.operacion === "-") {
        stockDespues = Math.max(0, Number((base - aj.cantidad).toFixed(3)));
      } else {
        stockDespues = Number(aj.cantidad.toFixed(3));
      }
      stockSimulado.set(prod.id, stockDespues);
      const antesTxt =
        stockAntes !== null && stockAntes !== undefined
          ? formatearCantidad(stockAntes)
          : "sin stock";
      mathEl.textContent = `${antesTxt} → ${formatearCantidad(stockDespues)}`;
    } else {
      mathEl.className = "stock-note-math profit-negative";
      mathEl.textContent = "Elige producto";
    }

    top.append(left, mathEl);
    row.appendChild(top);

    // Mostrar selector si hay múltiples coincidencias, o si no hubo coincidencia, o para poder corregir fácil
    const mostrarSelect = !prod || aj.candidatos.length > 1;
    if (mostrarSelect) {
      const sel = document.createElement("select");
      sel.className = "stock-note-select";

      const optOmitir = document.createElement("option");
      optOmitir.value = "";
      optOmitir.textContent = prod
        ? "— Omitir esta línea —"
        : "— Elegir producto manualmente (o dejar así para omitir) —";
      sel.appendChild(optOmitir);

      const opciones = aj.candidatos.length > 0 ? aj.candidatos : catalogoOrdenado;
      opciones.forEach((cand) => {
        const opt = document.createElement("option");
        opt.value = cand.id;
        const stTxt =
          cand.stock !== null ? `Stock: ${formatearCantidad(cand.stock)}` : "Sin stock";
        opt.textContent = `${cand.nombre} (${stTxt})`;
        if (cand.id === aj.productoIdSeleccionado) opt.selected = true;
        sel.appendChild(opt);
      });

      if (aj.candidatos.length > 0 && aj.candidatos.length < catalogoOrdenado.length) {
        const idsCand = new Set(aj.candidatos.map((c) => c.id));
        const grpOtros = document.createElement("optgroup");
        grpOtros.label = "Otros productos del catálogo";
        catalogoOrdenado.forEach((cand) => {
          if (idsCand.has(cand.id)) return;
          const opt = document.createElement("option");
          opt.value = cand.id;
          const stTxt =
            cand.stock !== null ? `Stock: ${formatearCantidad(cand.stock)}` : "Sin stock";
          opt.textContent = `${cand.nombre} (${stTxt})`;
          if (cand.id === aj.productoIdSeleccionado) opt.selected = true;
          grpOtros.appendChild(opt);
        });
        if (grpOtros.children.length > 0) sel.appendChild(grpOtros);
      }

      sel.addEventListener("change", () => {
        aj.productoIdSeleccionado = sel.value;
        renderizarPreviewAjustesStock();
      });
      row.appendChild(sel);
    }

    listEl.appendChild(row);
  });

  elImportStockPreview.appendChild(listEl);
  elImportStockPreview.classList.remove("hidden");

  elBtnConfirmarImportar.textContent =
    validos > 0 ? `Aplicar ajustes de stock (${validos})` : "Selecciona al menos un producto";
  elBtnConfirmarImportar.disabled = validos === 0;
}

function actualizarEstadoAjustesStock(ajustesLista) {
  productosPendientesImportar = [];
  ajustesStockPendientes = ajustesLista;

  elImportError.classList.add("hidden");
  elImportPreview.classList.add("hidden");
  if (elImportCostAlerts) elImportCostAlerts.classList.add("hidden");
  if (elGrupoModoImportar) elGrupoModoImportar.classList.add("hidden");
  if (elGrupoModoStock) elGrupoModoStock.classList.add("hidden");

  renderizarPreviewAjustesStock();
}

function actualizarEstadoImportacion(lista, errorTexto = "", opciones = {}) {
  productosPendientesImportar = lista;
  ajustesStockPendientes = [];
  if (elImportStockPreview) {
    elImportStockPreview.classList.add("hidden");
    elImportStockPreview.innerHTML = "";
  }
  if (elGrupoModoImportar) elGrupoModoImportar.classList.remove("hidden");
  elBtnConfirmarImportar.textContent = "Importar productos";
  actualizarVisibilidadModoStock();

  if (errorTexto) {
    elImportError.textContent = errorTexto;
    elImportError.classList.remove("hidden");
    elImportPreview.classList.add("hidden");
    if (elImportCostAlerts) elImportCostAlerts.classList.add("hidden");
    elBtnConfirmarImportar.disabled = true;
    return;
  }

  elImportError.classList.add("hidden");

  if (lista.length > 0) {
    let yaExisten = 0;
    let seranNuevos = 0;
    let conStock = 0;
    const vistosEnArchivo = new Set();

    lista.forEach((entrante) => {
      if (entrante.stock !== null) conStock++;
      const clave = entrante.codigo
        ? `c:${entrante.codigo.toLowerCase()}`
        : `n:${normalizarBusqueda(entrante.nombre)}`;
      if (encontrarProductoExistenteIndex(productos, entrante) !== -1 || vistosEnArchivo.has(clave)) {
        yaExisten++;
      } else {
        seranNuevos++;
      }
      vistosEnArchivo.add(clave);
    });

    const modo = elModoImportar.value;
    const modoStock = elModoStockImportar ? elModoStockImportar.value : "sumar";
    let resumenModo = "";
    if (modo === "actualizar") {
      resumenModo =
        yaExisten > 0
          ? `${seranNuevos} nuevo(s) y ${yaExisten} ya existen (se actualizarán sin duplicar)`
          : `${seranNuevos} producto(s) nuevo(s)`;
      if (conStock > 0) {
        if (modoStock === "sumar") {
          resumenModo += ` · ${conStock} con stock (se sumará al actual)`;
        } else if (modoStock === "reemplazar") {
          resumenModo += ` · ${conStock} con stock (reemplazará el actual)`;
        } else {
          resumenModo += ` · se conservará tu stock actual`;
        }
      }
    } else if (modo === "reemplazar") {
      resumenModo = `se reemplazará todo el catálogo por ${lista.length} producto(s)`;
    } else {
      resumenModo =
        yaExisten > 0
          ? `se agregarán ${lista.length} al final (${yaExisten} podrían duplicarse)`
          : `se agregarán ${lista.length} producto(s)`;
    }

    const ejemplos = lista
      .slice(0, 3)
      .map((p) => {
        const precioTxt =
          p.precioCosto > 0
            ? `${formatearPrecio(p.precioCosto)} → ${formatearPrecio(p.precioVenta)}`
            : formatearPrecio(p.precioVenta);
        return `${p.nombre} [${p.categoria}] (${precioTxt})`;
      })
      .join(" · ");
    const extra = lista.length > 3 ? ` y ${lista.length - 3} más` : "";
    const omitidas = Number(opciones.lineasOmitidas) || 0;
    const avisoOmitidas =
      omitidas > 0
        ? ` ⚠ ${omitidas} línea(s) no se entendieron y se omitirán.`
        : "";
    elImportPreview.textContent = `${lista.length} producto(s) detectado(s) — ${resumenModo}. Ej: ${ejemplos}${extra}.${avisoOmitidas}`;
    elImportPreview.classList.remove("hidden");
    renderizarAlertasCostoImportacion(lista, modo);
    elBtnConfirmarImportar.disabled = false;
  } else {
    elImportPreview.classList.add("hidden");
    if (elImportCostAlerts) elImportCostAlerts.classList.add("hidden");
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
          "Para archivos .xlsx se necesita conexión la primera vez. También puedes importar como CSV o pegar desde notas."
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
    actualizarEstadoImportacion([], "Ocurrió un error al leer el archivo seleccionado.");
  }
}

const NUMEROS_PALABRAS_ES = {
  cero: 0,
  un: 1,
  uno: 1,
  una: 1,
  dos: 2,
  tres: 3,
  cuatro: 4,
  cinco: 5,
  seis: 6,
  siete: 7,
  ocho: 8,
  nueve: 9,
  diez: 10,
  once: 11,
  doce: 12,
  trece: 13,
  catorce: 14,
  quince: 15,
  dieciseis: 16,
  diecisiete: 17,
  dieciocho: 18,
  diecinueve: 19,
  veinte: 20,
  veintiun: 21,
  veintiuno: 21,
  veintiuna: 21,
  veintidos: 22,
  veintitres: 23,
  veinticuatro: 24,
  veinticinco: 25,
  veintiseis: 26,
  veintisiete: 27,
  veintiocho: 28,
  veintinueve: 29,
  treinta: 30,
  cuarenta: 40,
  cincuenta: 50,
  sesenta: 60,
  setenta: 70,
  ochenta: 80,
  noventa: 90,
  cien: 100,
  ciento: 100,
  doscientos: 200,
  trescientos: 300,
  cuatrocientos: 400,
  quinientos: 500
};

function normalizarTokenNota(token) {
  return String(token || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/^s\/\.?/i, "")
    .replace(/(\d),(\d)/g, "$1.$2")
    .replace(/[.,;:!?]+$/g, "")
    .trim();
}

function parsearEnteroHabladoEs(tokens) {
  if (!tokens || tokens.length === 0) return null;
  if (tokens.length === 1 && /^\d+$/.test(tokens[0])) {
    return parseInt(tokens[0], 10);
  }
  let total = 0;
  let i = 0;
  if (tokens[i] in NUMEROS_PALABRAS_ES && NUMEROS_PALABRAS_ES[tokens[i]] >= 100) {
    total += NUMEROS_PALABRAS_ES[tokens[i]];
    i++;
  }
  if (i < tokens.length) {
    const val = NUMEROS_PALABRAS_ES[tokens[i]];
    if (val === undefined || val >= 100) return null;
    if (val >= 30 && val <= 90 && val % 10 === 0) {
      total += val;
      i++;
      if (i + 1 < tokens.length && tokens[i] === "y") {
        const u = NUMEROS_PALABRAS_ES[tokens[i + 1]];
        if (u !== undefined && u >= 1 && u <= 9) {
          total += u;
          i += 2;
        }
      }
    } else {
      total += val;
      i++;
    }
  }
  return i === tokens.length ? total : null;
}

function parsearPrecioHabladoTokens(rawTokens, { requiereMoneda = false } = {}) {
  const tokens = rawTokens.filter(Boolean);
  if (tokens.length === 0) return null;

  // Caso especial: "sol y medio" / "un sol y medio"
  if (
    (tokens.length === 3 && tokens[0] === "sol" && tokens[1] === "y" && (tokens[2] === "medio" || tokens[2] === "media")) ||
    (tokens.length === 4 && tokens[0] === "un" && tokens[1] === "sol" && tokens[2] === "y" && (tokens[3] === "medio" || tokens[3] === "media"))
  ) {
    return 1.5;
  }

  // Caso 1: solo céntimos ("cincuenta centimos", "50 centimos")
  const ultimo = tokens[tokens.length - 1];
  if (ultimo === "centimo" || ultimo === "centimos") {
    const solIdx = tokens.findIndex((t) => t === "sol" || t === "soles");
    if (solIdx === -1) {
      const c = parsearEnteroHabladoEs(tokens.slice(0, -1));
      if (c !== null && c > 0 && c < 100) return redondearMoneda(c / 100);
      return null;
    }
  }

  // Caso 2: contiene "sol" o "soles" ("dos soles", "tres soles con cincuenta", "2.50 soles", "2 soles 50")
  const solIdx = tokens.findIndex((t) => t === "sol" || t === "soles");
  if (solIdx !== -1) {
    const izq = tokens.slice(0, solIdx);
    let der = tokens.slice(solIdx + 1);
    if (der.length > 0 && (der[der.length - 1] === "centimo" || der[der.length - 1] === "centimos")) {
      der = der.slice(0, -1);
    }
    if (der.length > 0 && (der[0] === "con" || der[0] === "y")) {
      der = der.slice(1);
    }

    let soles = null;
    if (izq.length === 1 && /^\d+(?:\.\d+)?$/.test(izq[0])) {
      soles = parseFloat(izq[0]);
    } else if (izq.length > 0) {
      soles = parsearEnteroHabladoEs(izq);
    }
    if (soles === null || soles < 0) return null;

    if (der.length === 0) return redondearMoneda(soles);
    if (der.length === 1 && (der[0] === "medio" || der[0] === "media")) {
      return redondearMoneda(soles + 0.5);
    }
    const cents = parsearEnteroHabladoEs(der);
    if (cents !== null && cents >= 1 && cents < 100) {
      return redondearMoneda(soles + cents / 100);
    }
    return null;
  }

  // Sin palabra de moneda: solo aceptar si fue precedido por conector explícito ("está", "cuesta", "vale", "a", "venta", etc.)
  if (requiereMoneda) return null;

  if (tokens.length === 1 && /^\d+(?:\.\d+)?$/.test(tokens[0])) {
    return redondearMoneda(parseFloat(tokens[0]));
  }

  // "<entero> y medio" (ej. "dos y medio" -> 2.50)
  if (
    tokens.length >= 3 &&
    tokens[tokens.length - 2] === "y" &&
    (tokens[tokens.length - 1] === "medio" || tokens[tokens.length - 1] === "media")
  ) {
    const ent = parsearEnteroHabladoEs(tokens.slice(0, -2));
    if (ent !== null && ent >= 0) return redondearMoneda(ent + 0.5);
  }

  // "<entero> con <centimos>" (ej. "tres con cincuenta" -> 3.50)
  const conIdx = tokens.indexOf("con");
  if (conIdx > 0 && conIdx < tokens.length - 1) {
    const ent = parsearEnteroHabladoEs(tokens.slice(0, conIdx));
    const cents = parsearEnteroHabladoEs(tokens.slice(conIdx + 1));
    if (ent !== null && cents !== null && cents >= 1 && cents < 100) {
      return redondearMoneda(ent + cents / 100);
    }
  }

  // Número entero hablado completo (ej. "dos", "treinta y cinco", "ciento veinte")
  const enteroUnico = parsearEnteroHabladoEs(tokens);
  if (enteroUnico !== null && enteroUnico > 0) {
    return redondearMoneda(enteroUnico);
  }

  // "<entero> <centimos>" sin "con" (ej. "cuatro cincuenta" -> 4.50, "tres veinte" -> 3.20)
  for (let cut = tokens.length - 1; cut >= 1; cut--) {
    const ent = parsearEnteroHabladoEs(tokens.slice(0, cut));
    const cents = parsearEnteroHabladoEs(tokens.slice(cut));
    if (ent !== null && ent >= 0 && cents !== null && cents >= 10 && cents <= 99) {
      return redondearMoneda(ent + cents / 100);
    }
  }

  return null;
}

function extraerPrecioHabladoDeLinea(texto) {
  const tokens = String(texto || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (tokens.length < 2) return null;

  const normTokens = tokens.map(normalizarTokenNota);
  const conectores = new Set(["esta", "cuesta", "vale", "sale", "a", "en"]);

  for (let i = 1; i < tokens.length; i++) {
    const tok = normTokens[i];
    if (conectores.has(tok)) {
      let start = i + 1;
      if (start < tokens.length && normTokens[start] === "a" && (tok === "esta" || tok === "sale")) {
        start++;
      }
      if (start < tokens.length && /^s\/\.?$/i.test(tokens[start])) {
        start++;
      }
      if (start >= tokens.length) continue;
      const valor = parsearPrecioHabladoTokens(normTokens.slice(start), { requiereMoneda: false });
      if (valor !== null && valor > 0) {
        return {
          precio: valor,
          resto: tokens.slice(0, i).join(" ").replace(/[,;:\-]+$/, "").trim()
        };
      }
    } else {
      let start = i;
      if (/^s\/\.?$/i.test(tokens[start])) start++;
      if (start >= tokens.length) continue;
      const slice = normTokens.slice(start);
      const tieneMoneda = slice.some((t) => t === "sol" || t === "soles" || t === "centimo" || t === "centimos");
      if (!tieneMoneda) continue;
      const valor = parsearPrecioHabladoTokens(slice, { requiereMoneda: true });
      if (valor !== null && valor > 0) {
        return {
          precio: valor,
          resto: tokens.slice(0, i).join(" ").replace(/[,;:\-]+$/, "").trim()
        };
      }
    }
  }
  return null;
}

function parsearLineaNotaLibre(lineaRaw) {
  let limpia = String(lineaRaw || "")
    .trim()
    .replace(/^[\u2022•·\-*+✅☑✔]+\s*/, "")
    .replace(/[.!?]+$/, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!limpia || limpia.length < 2) return null;

  let precioVenta = null;
  let precioCosto = null;
  let precioMayor = null;
  let stock = null;
  let unidad = "";

  // 1. Extraer palabras clave con valor numérico: venta 9, costo 5, mayor 4.5, stock 20 (también soporta "soles" opcional)
  limpia = limpia.replace(
    /\b(?:venta|pvp|precio)\s*[:=]?\s*(?:a\s+)?(?:s\/\.?\s*)?(\d+(?:[.,]\d+)?)(?:\s+soles?)?\b/gi,
    (_, num) => {
      precioVenta = redondearMoneda(parseFloat(num.replace(",", ".")));
      return " ";
    }
  );
  limpia = limpia.replace(
    /\b(?:costo|compra)\s*[:=]?\s*(?:a\s+)?(?:s\/\.?\s*)?(\d+(?:[.,]\d+)?)(?:\s+soles?)?\b/gi,
    (_, num) => {
      precioCosto = redondearMoneda(parseFloat(num.replace(",", ".")));
      return " ";
    }
  );
  limpia = limpia.replace(
    /\b(?:mayor|mayorista)\s*[:=]?\s*(?:a\s+)?(?:s\/\.?\s*)?(\d+(?:[.,]\d+)?)(?:\s+soles?)?\b/gi,
    (_, num) => {
      precioMayor = redondearMoneda(parseFloat(num.replace(",", ".")));
      return " ";
    }
  );
  limpia = limpia.replace(
    /\b(?:stock|cant(?:idad)?|inv(?:entario)?)\s*[:=]?\s*(\d+(?:[.,]\d+)?)\b/gi,
    (_, num) => {
      stock = Number(parseFloat(num.replace(",", ".")).toFixed(3));
      return " ";
    }
  );

  // 2. Extraer unidad si está presente (incluye "el kilo", "por kilo", "la botella", etc.)
  const unidadesMap = [
    { re: /(?:\b(?:el|la|por|al|x)\s+)?\b(?:kg|kilos?|granel)\b/i, u: "Kg" },
    { re: /(?:\b(?:el|la|por|al|x)\s+)?\b(?:botellas?|bot\.?)\b/i, u: "Botella" },
    { re: /(?:\b(?:el|la|por|al|x)\s+)?\b(?:latas?)\b/i, u: "Lata" },
    { re: /(?:\b(?:el|la|por|al|x)\s+)?\b(?:cajas?)\b/i, u: "Caja" },
    { re: /(?:\b(?:el|la|por|al|x)\s+)?\b(?:bolsas?)\b/i, u: "Bolsa" },
    { re: /(?:\b(?:el|la|por|al|x)\s+)?\b(?:paquetes?|paq\.?)\b/i, u: "Paquete" },
    { re: /(?:\b(?:el|la|por|al|x)\s+)?\b(?:litros?|lt\.?)\b/i, u: "Litro" },
    { re: /(?:\b(?:el|la|por|al|x)\s+)?\b(?:sixpack|six\s*pack)\b/i, u: "Sixpack" },
    { re: /(?:\b(?:el|la|por|al|x)\s+)?\b(?:docenas?|doc\.?)\b/i, u: "Docena" },
    { re: /(?:\b(?:el|la|por|al|x)\s+)?\b(?:unidades?|unid\.?|und\.?)\b/i, u: "Unidad" }
  ];
  for (const itemU of unidadesMap) {
    if (itemU.re.test(limpia)) {
      unidad = itemU.u;
      limpia = limpia.replace(itemU.re, " ");
      break;
    }
  }

  // 3. Si no hubo palabras clave de venta/costo, detectar primero frases dictadas/naturales
  //    (ej. "Lavavajilla Sapolio 200g está dos soles", "La vajilla cuesta tres cincuenta", "Huevo a 50 céntimos")
  limpia = limpia.replace(/\s+/g, " ").trim();
  if (precioVenta === null && precioCosto === null) {
    const hablado = extraerPrecioHabladoDeLinea(limpia);
    if (hablado && hablado.resto) {
      precioVenta = hablado.precio;
      limpia = hablado.resto;
    }
  }

  // 4. Si aún no hay precio, detectar números sueltos al final (ej. "arroz costeño 3.80 4.80" o "papa 3.50")
  if (precioVenta === null && precioCosto === null) {
    const nums = [];
    const tokens = limpia.split(" ");
    // Recoger números puros (o con S/) desde el final sin tocar medidas pegadas como 625ml o 3l
    while (tokens.length > 1) {
      const last = tokens[tokens.length - 1];
      const mNum = last.match(/^(?:s\/\.?)?(\d+(?:[.,]\d+)?)$/i);
      if (mNum) {
        nums.unshift(redondearMoneda(parseFloat(mNum[1].replace(",", "."))));
        tokens.pop();
        // Quitar "S/" suelto si estaba justo antes del número
        if (tokens.length > 1 && /^s\/\.?$/i.test(tokens[tokens.length - 1])) {
          tokens.pop();
        }
      } else {
        break;
      }
    }
    limpia = tokens.join(" ").trim();
    if (nums.length >= 2) {
      precioCosto = nums[0];
      precioVenta = nums[1];
    } else if (nums.length === 1) {
      precioVenta = nums[0];
    }
  }

  // Necesitamos al menos un precio (venta o costo) para considerar la línea válida
  if (precioVenta === null && precioCosto === null) return null;

  // 5. Limpiar conectores sueltos al final y detectar categoría explícita por alias
  let categoria = "";
  const palabras = limpia
    .replace(/\bs\/\.?\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .map((w) => w.replace(/[,;:]+$/, ""))
    .filter(Boolean);

  while (
    palabras.length > 1 &&
    /^(?:de|el|la|por|a|en|esta|está|cuesta|vale|sale|s\/\.?)$/i.test(palabras[palabras.length - 1])
  ) {
    palabras.pop();
  }

  // Probar frases de 3 palabras (ej. "frutas y verduras", "carnes y pollos") y luego palabras individuales
  if (palabras.length >= 4) {
    for (let i = palabras.length - 3; i >= 1; i--) {
      const trio = `${palabras[i]} ${palabras[i + 1]} ${palabras[i + 2]}`;
      const res = resolverAliasCategoria(trio);
      if (res) {
        categoria = res;
        palabras.splice(i, 3);
        break;
      }
    }
  }
  if (!categoria && palabras.length >= 2) {
    for (let i = palabras.length - 1; i >= 1; i--) {
      const res = resolverAliasCategoria(palabras[i]);
      if (res) {
        categoria = res;
        palabras.splice(i, 1);
        break;
      }
    }
  }

  const nombreRaw = palabras.join(" ").trim();
  if (!nombreRaw || nombreRaw.length < 2) return null;

  const nombre = nombreRaw.charAt(0).toUpperCase() + nombreRaw.slice(1);
  if (!categoria) categoria = inferirCategoria(nombre);
  if (!unidad) unidad = inferirUnidad(nombre);

  return {
    id: generarId(),
    nombre,
    categoria,
    unidad,
    precioCosto: precioCosto !== null ? precioCosto : 0,
    precioVenta: precioVenta !== null ? precioVenta : 0,
    precioMayor: precioMayor !== null && precioMayor > 0 ? precioMayor : null,
    cantidadMayor: 6,
    stock: stock !== null ? stock : null,
    stockMinimo: 5,
    codigo: "",
    favorito: false,
    vencimiento: "",
    esBebida: esCategoriaBebida(categoria),
    recargoHelada: null
  };
}

function parsearNotasLibresEspaciadas(texto) {
  const lineas = String(texto || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const resultados = [];
  lineas.forEach((linea) => {
    const item = parsearLineaNotaLibre(linea);
    if (item) resultados.push(item);
  });
  return resultados;
}

function manejarNotasImportar() {
  const texto = elInputNotas.value.trim();
  if (!texto) {
    actualizarEstadoImportacion([]);
    return;
  }

  // Primero detectar si son notas rápidas de ajuste de stock (+N, -N, =N)
  const ajustesStock = parsearNotasStock(texto);
  if (ajustesStock.length > 0) {
    actualizarEstadoAjustesStock(ajustesStock);
    return;
  }

  const totalLineas = texto
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean).length;

  // Si tiene comas, punto y coma o tabuladores, intentar CSV/filas primero
  let detectados = [];
  let esCsv = false;
  if (/[,;\t]/.test(texto)) {
    const filas = textoAFilas(texto);
    detectados = convertirFilasAProductos(filas);
    if (detectados.length > 0) esCsv = true;
  }

  // Si no tenía comas (o no matcheó como CSV), usar el lector libre espaciado sin comas
  if (detectados.length === 0) {
    detectados = parsearNotasLibresEspaciadas(texto);
  }

  if (detectados.length === 0) {
    actualizarEstadoImportacion(
      [],
      "No se reconocieron productos ni ajustes de stock. Prueba: 'Lavavajilla Sapolio 200g está dos soles', 'arroz 3.8 4.8 kg' o '+29 agua loa 625'."
    );
    return;
  }
  const lineasOmitidas = esCsv ? 0 : Math.max(0, totalLineas - detectados.length);
  actualizarEstadoImportacion(detectados, "", { lineasOmitidas });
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

function confirmarImportacion(event) {
  event.preventDefault();

  // Caso 1: Aplicar ajustes rápidos de stock desde notas (+, -, =)
  if (ajustesStockPendientes.length > 0) {
    const aplicables = ajustesStockPendientes.filter((a) => a.productoIdSeleccionado);
    if (aplicables.length === 0) return;

    const modificados = new Set();
    aplicables.forEach((aj) => {
      const prod = productos.find((p) => p.id === aj.productoIdSeleccionado);
      if (!prod) return;
      const base = prod.stock !== null ? prod.stock : 0;
      if (aj.operacion === "+") {
        prod.stock = Number((base + aj.cantidad).toFixed(3));
      } else if (aj.operacion === "-") {
        prod.stock = Math.max(0, Number((base - aj.cantidad).toFixed(3)));
      } else {
        prod.stock = Number(aj.cantidad.toFixed(3));
      }
      modificados.add(prod.id);
    });

    guardarProductos();
    elInputNotas.value = "";
    actualizarEstadoImportacion([]);
    renderizarTodo();
    cambiarVista("catalogo");
    mostrarToast(
      `Stock actualizado en ${modificados.size} ${
        modificados.size === 1 ? "producto" : "productos"
      }`
    );
    return;
  }

  // Caso 2: Importación normal de productos (CSV / Excel / Notas con precios)
  if (productosPendientesImportar.length === 0) return;

  const cantidad = productosPendientesImportar.length;
  const modo = elModoImportar.value;
  const modoStock = elModoStockImportar ? elModoStockImportar.value : "sumar";
  let mensaje = `Se importaron ${cantidad} producto(s)`;

  if (modo === "reemplazar") {
    if (!confirm(`¿Reemplazar tu lista actual por los ${cantidad} productos importados?`)) {
      return;
    }
    productos = productosPendientesImportar;
  } else if (modo === "actualizar") {
    let actualizados = 0;
    let nuevos = 0;
    let stockSumados = 0;
    let subidasCosto = 0;

    productosPendientesImportar.forEach((entrante) => {
      const idx = encontrarProductoExistenteIndex(productos, entrante);

      if (idx !== -1) {
        const previo = productos[idx];
        if (previo.precioCosto > 0 && entrante.precioCosto > previo.precioCosto + 0.005) {
          subidasCosto++;
        }
        let stockFinal = previo.stock;
        if (entrante.stock !== null && modoStock !== "ignorar") {
          if (modoStock === "sumar") {
            stockFinal = Number(((previo.stock ?? 0) + entrante.stock).toFixed(3));
            stockSumados++;
          } else {
            stockFinal = entrante.stock;
          }
        }
        productos[idx] = {
          ...previo,
          precioCosto: entrante.precioCosto,
          precioVenta: entrante.precioVenta,
          precioMayor: entrante.precioMayor !== null ? entrante.precioMayor : previo.precioMayor,
          stock: stockFinal,
          fechaVencimiento: entrante.fechaVencimiento || previo.fechaVencimiento,
          proveedor: entrante.proveedor || previo.proveedor,
          fechaPrecio: entrante.fechaPrecio || fechaHoyISO(),
          codigo: entrante.codigo || previo.codigo,
          categoria: previo.categoria === "General" ? entrante.categoria : previo.categoria
        };
        actualizados++;
      } else {
        productos.push(entrante);
        nuevos++;
      }
    });

    mensaje = `Importado: ${nuevos} nuevo(s), ${actualizados} actualizado(s)`;
    if (stockSumados > 0) {
      mensaje += ` · ${stockSumados} restock`;
    }
    if (subidasCosto > 0) {
      mensaje += ` · ${subidasCosto} subió costo`;
    }
  } else {
    productos = [...productos, ...productosPendientesImportar];
  }

  guardarProductos();
  elFormImportar.reset();
  elModoImportar.value = "actualizar";
  if (elModoStockImportar) elModoStockImportar.value = "sumar";
  actualizarVisibilidadModoStock();
  elInputArchivo.value = "";
  elInputNotas.value = "";
  actualizarEstadoImportacion([]);
  renderizarTodo();
  cambiarVista("catalogo");
  mostrarToast(mensaje);
}

// --- Exportar CSV / Respaldo JSON ---
function exportarCSV() {
  const encabezados = [
    "Fecha",
    "Proveedor",
    "Código",
    "Producto",
    "Categoría",
    "Unidad",
    "Costo Unitario",
    "Precio Venta",
    "Precio Mayor",
    "Stock",
    "Vencimiento"
  ];
  const filas = productos.map((p) =>
    [
      escaparCSV(p.fechaPrecio || fechaHoyISO()),
      escaparCSV(p.proveedor || ""),
      escaparCSV(p.codigo || ""),
      escaparCSV(p.nombre),
      escaparCSV(p.categoria),
      escaparCSV(p.unidad),
      Number(p.precioCosto).toFixed(2),
      Number(p.precioVenta).toFixed(2),
      p.precioMayor !== null ? Number(p.precioMayor).toFixed(2) : "",
      p.stock !== null ? p.stock : "",
      escaparCSV(p.fechaVencimiento || "")
    ].join(",")
  );

  const csv = [encabezados.join(","), ...filas].join("\n");
  descargarArchivo(csv, "preciotienda-catalogo.csv", "text/csv;charset=utf-8;", true);
  mostrarToast("Catálogo exportado a CSV");
}

function descargarPlantillaCSV() {
  const ejemplo = [
    "Producto,Categoría,Unidad,Precio Costo,Precio Venta,Precio Mayor,Stock,Código",
    "Arroz extra Costeño,Abarrotes,Kg,3.80,4.80,4.40,18,7750243001012",
    "Leche evaporada Gloria 400g,Lácteos,Lata,3.40,4.20,3.90,24,7751271001014",
    "Gaseosa Inca Kola 1.5L,Bebidas,Botella,5.50,7.00,6.50,12,"
  ].join("\n");
  descargarArchivo(ejemplo, "plantilla-preciotienda.csv", "text/csv;charset=utf-8;", true);
}

function actualizarEstadoRespaldoUI() {
  const info = obtenerInfoRespaldo();
  const usoKB = calcularUsoAlmacenamientoKB();

  if (elBackupStatusInfo) {
    let estadoTxt = "Aún no has descargado un respaldo JSON";
    if (info.fechaISO) {
      const f = new Date(info.fechaISO);
      const fechaLegible = f.toLocaleDateString("es-PE", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
      });
      estadoTxt =
        info.dias === 0
          ? `Último respaldo: hoy (${fechaLegible})`
          : `Último respaldo: hace ${info.dias} día(s) (${fechaLegible})`;
    }
    elBackupStatusInfo.textContent = `${estadoTxt} · Espacio usado: ${usoKB} KB`;
  }

  if (elBackupBanner) {
    const mostrar = debeMostrarAvisoRespaldo(productos.length, ventas.length);
    elBackupBanner.classList.toggle("hidden", !mostrar);
    if (mostrar && elBackupBannerText) {
      elBackupBannerText.textContent =
        info.dias === null
          ? "Recomendación: descarga un respaldo JSON para proteger tu catálogo y ventas."
          : `Llevas ${info.dias} días sin descargar un respaldo de tu tienda.`;
    }
  }
}

function exportarJSON() {
  const respaldo = {
    app: "PrecioTienda",
    version: 5,
    fecha: new Date().toISOString(),
    ajustes,
    productos,
    cuentas: estadoCuentas,
    ventas,
    clientes,
    caja: estadoCaja
  };
  descargarArchivo(
    JSON.stringify(respaldo, null, 2),
    `preciotienda-respaldo-${fechaHoyISO()}.json`,
    "application/json;charset=utf-8;"
  );
  registrarRespaldoAhora();
  actualizarEstadoRespaldoUI();
  mostrarToast("Respaldo JSON completo descargado");
}

async function restaurarRespaldoJSON(event) {
  const archivo = event.target.files && event.target.files[0];
  if (!archivo) return;

  try {
    const texto = await archivo.text();
    const data = JSON.parse(texto);
    const lista = Array.isArray(data) ? data : data.productos;
    if (!Array.isArray(lista)) {
      mostrarToast("Archivo JSON no válido");
      return;
    }
    const normalizados = lista.map(normalizarProducto).filter((p) => p.nombre);
    if (normalizados.length === 0) {
      mostrarToast("El respaldo no contiene productos");
      return;
    }
    if (!confirm(`¿Restaurar ${normalizados.length} producto(s) desde este respaldo?`)) return;
    productos = normalizados;
    if (data.ajustes && typeof data.ajustes === "object") {
      ajustes = {
        nombreTienda: String(data.ajustes.nombreTienda || ajustes.nombreTienda).trim() || DEFAULT_SETTINGS.nombreTienda,
        moneda: String(data.ajustes.moneda || ajustes.moneda).trim() || DEFAULT_SETTINGS.moneda,
        margenAlerta: Number.isFinite(Number(data.ajustes.margenAlerta))
          ? Number(data.ajustes.margenAlerta)
          : ajustes.margenAlerta,
        recargoHelada:
          data.ajustes.recargoHelada !== undefined &&
          Number.isFinite(Number(data.ajustes.recargoHelada)) &&
          Number(data.ajustes.recargoHelada) >= 0
            ? Number(data.ajustes.recargoHelada)
            : ajustes.recargoHelada
      };
      guardarAjustesStorage();
    }
    if (data.cuentas && Array.isArray(data.cuentas.lista) && data.cuentas.lista.length > 0) {
      const listaCuentas = data.cuentas.lista.map(normalizarCuenta);
      const activaId = listaCuentas.some((c) => c.id === data.cuentas.activaId)
        ? data.cuentas.activaId
        : listaCuentas[0].id;
      estadoCuentas = { activaId, lista: listaCuentas };
      guardarCuentas();
    }
    if (Array.isArray(data.ventas)) {
      ventas = data.ventas;
      guardarVentas();
    }
    if (Array.isArray(data.clientes)) {
      clientes = data.clientes.map(normalizarCliente).filter((c) => c.nombre);
      guardarClientes();
    }
    if (data.caja && typeof data.caja === "object") {
      estadoCaja = normalizarEstadoCaja(data.caja);
      guardarEstadoCaja(estadoCaja);
    }
    guardarProductos();
    registrarRespaldoAhora();
    renderizarTodo();
    cambiarVista("catalogo");
    mostrarToast(`Respaldo restaurado (${normalizados.length} productos)`);
  } catch (err) {
    mostrarToast("No se pudo leer el respaldo JSON");
  } finally {
    elInputRespaldoJson.value = "";
  }
}

// --- Eventos ---
elBtnTema.addEventListener("click", alternarTema);
elThemeOpts.forEach((btn) => {
  btn.addEventListener("click", () => {
    aplicarTema(btn.dataset.themeChoice);
    mostrarToast("Tema actualizado");
  });
});

elNavBtns.forEach((btn) => {
  btn.addEventListener("click", () => cambiarVista(btn.dataset.view));
});
document.getElementById("kpi-ir-lista").addEventListener("click", () => cambiarVista("lista"));

document.getElementById("btn-nuevo").addEventListener("click", () => abrirModalNuevo());
elFabNuevo.addEventListener("click", () => abrirModalNuevo());
document.getElementById("btn-cerrar-modal").addEventListener("click", () => elModal.close());
document.getElementById("btn-cancelar").addEventListener("click", () => elModal.close());
elInputNombre.addEventListener("input", verificarDuplicadoEnModal);
elInputCodigo.addEventListener("input", verificarDuplicadoEnModal);
elBtnDuplicadoEditar.addEventListener("click", () => {
  if (!productoDuplicadoDetectado) return;
  abrirModalEditar(productoDuplicadoDetectado);
});
elBtnDuplicadoRestock.addEventListener("click", () => {
  if (!productoDuplicadoDetectado) return;
  const prod = productoDuplicadoDetectado;
  elModal.close();
  abrirModalRapido(prod);
  elRapidoSumarStock.focus();
});
elInputCosto.addEventListener("input", actualizarPreviewGanancia);
elInputVenta.addEventListener("input", actualizarPreviewGanancia);
elInputCategoria.addEventListener("change", () => {
  sincronizarInputsPersonalizados();
  sincronizarHeladaEnModal();
  if (elInputCategoria.value === "__nueva__") elInputCategoriaNueva.focus();
});
elInputCategoriaNueva.addEventListener("input", sincronizarHeladaEnModal);
if (elInputRecargoHelada) {
  elInputRecargoHelada.addEventListener("input", sincronizarHeladaEnModal);
}
elHeladaChips.forEach((chip) => {
  chip.addEventListener("click", () => {
    if (!elInputRecargoHelada) return;
    elInputRecargoHelada.value = chip.dataset.helada;
    sincronizarHeladaEnModal();
  });
});
elInputUnidad.addEventListener("change", () => {
  sincronizarInputsPersonalizados();
  if (elInputUnidad.value === "__nueva__") elInputUnidadNueva.focus();
});
elMarginChips.forEach((chip) => {
  chip.addEventListener("click", () => aplicarMargenSugerido(Number(chip.dataset.margin)));
});
elForm.addEventListener("submit", guardarDesdeFormulario);

// Edición rápida
document.getElementById("btn-cerrar-rapido").addEventListener("click", () => elModalRapido.close());
document.getElementById("btn-cancelar-rapido").addEventListener("click", () => elModalRapido.close());
elRestockChips.forEach((chip) => {
  chip.addEventListener("click", () => aplicarRestockRapido(Number(chip.dataset.restock)));
});
elBtnRapidoSumar.addEventListener("click", () => aplicarRestockRapido(elRapidoSumarStock.value));
elRapidoSumarStock.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    aplicarRestockRapido(elRapidoSumarStock.value);
  }
});
elFormRapido.addEventListener("submit", guardarEdicionRapida);

// Categorías
if (elBtnGestionarCategorias) {
  elBtnGestionarCategorias.addEventListener("click", abrirModalCategorias);
}
if (elModalCategorias) {
  document.getElementById("btn-cerrar-categorias").addEventListener("click", () => elModalCategorias.close());
}

// Lote
document.getElementById("btn-lote-precios").addEventListener("click", abrirModalLote);
document.getElementById("btn-cerrar-lote").addEventListener("click", () => elModalLote.close());
document.getElementById("btn-cancelar-lote").addEventListener("click", () => elModalLote.close());
elLoteCategoria.addEventListener("change", actualizarPreviewLote);
elLoteTipo.addEventListener("change", actualizarPreviewLote);
elLoteValor.addEventListener("input", actualizarPreviewLote);
elFormLote.addEventListener("submit", aplicarAjusteLote);

// Por monto / Calculadora a granel
document.getElementById("btn-cerrar-monto").addEventListener("click", () => elModalMonto.close());
document.getElementById("btn-cancelar-monto").addEventListener("click", () => elModalMonto.close());
elMontoValor.addEventListener("input", () => actualizarPreviewMonto("monto"));
if (elGranelGramos) {
  elGranelGramos.addEventListener("input", () => actualizarPreviewMonto("peso"));
}
elGranelUnidadBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    aplicarUnidadGranelModal(btn.dataset.granelUnidad, true);
  });
});
elGranelMontosBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    const m = parseFloat(btn.dataset.granelMonto);
    if (!Number.isNaN(m) && m > 0) {
      elMontoValor.value = m.toFixed(2);
      actualizarPreviewMonto("monto");
    }
  });
});
elFormMonto.addEventListener("submit", aplicarPorMonto);

// Fiado pasado
if (elBtnNuevoFiadoPasado) {
  elBtnNuevoFiadoPasado.addEventListener("click", () => abrirModalFiadoPasado(""));
}
if (elBtnClienteFiadoPasado) {
  elBtnClienteFiadoPasado.addEventListener("click", () => {
    const cli = clientes.find((c) => c.id === clienteDetalleActualId);
    abrirModalFiadoPasado(cli ? cli.nombre : "");
  });
}
if (elModalFiadoPasado) {
  document.getElementById("btn-cerrar-fiado-pasado").addEventListener("click", () => elModalFiadoPasado.close());
  document.getElementById("btn-cancelar-fiado-pasado").addEventListener("click", () => elModalFiadoPasado.close());
  elFiadoPasadoMonto.addEventListener("input", actualizarPreviewFiadoPasado);
  elFiadoPasadoAbono.addEventListener("input", actualizarPreviewFiadoPasado);
  elFormFiadoPasado.addEventListener("submit", guardarFiadoPasado);
}

// Escáner
document.getElementById("btn-scan-catalogo").addEventListener("click", escanearEnCatalogo);
document.getElementById("btn-scan-lista").addEventListener("click", escanearEnLista);
document.getElementById("btn-scan-modal").addEventListener("click", () => {
  abrirScanner((codigo) => {
    elInputCodigo.value = codigo;
    verificarDuplicadoEnModal();
    mostrarToast(`Código leído: ${codigo}`);
  });
});
document.getElementById("btn-cerrar-scanner").addEventListener("click", () => {
  detenerScanner();
  elModalScanner.close();
});
elModalScanner.addEventListener("close", detenerScanner);
document.getElementById("btn-scanner-manual").addEventListener("click", () => {
  completarEscaneo(elScannerManualInput.value);
});
elScannerManualInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    completarEscaneo(elScannerManualInput.value);
  }
});

// Catálogo filtros y selección múltiple
elBusqueda.addEventListener("input", renderizarCatalogo);
elOrdenar.addEventListener("change", renderizarCatalogo);
document.getElementById("btn-limpiar-filtros").addEventListener("click", () => {
  elBusqueda.value = "";
  filtroActual = "todas";
  renderizarCatalogo();
});
elBtnModoSeleccion.addEventListener("click", () => alternarModoSeleccion());
document.getElementById("btn-bulk-todos").addEventListener("click", seleccionarTodosVisibles);
document.getElementById("btn-bulk-ninguno").addEventListener("click", limpiarSeleccion);
elBtnBulkEliminar.addEventListener("click", eliminarSeleccionados);
document.getElementById("btn-bulk-cancelar").addEventListener("click", () => alternarModoSeleccion(false));

// Lista / Cuentita
document.getElementById("btn-nueva-cuenta-tab").addEventListener("click", agregarNuevaCuentaTab);
document.getElementById("btn-limpiar-cuenta").addEventListener("click", limpiarCuentaActual);
document.getElementById("btn-cobrar-venta").addEventListener("click", cobrarYGuardarVenta);
document.getElementById("btn-cuenta-whatsapp").addEventListener("click", compartirCuentaWhatsApp);
document.getElementById("btn-cuenta-copiar").addEventListener("click", copiarCuenta);

elCuentaCliente.addEventListener("input", () => {
  cuentaActiva().cliente = elCuentaCliente.value;
  guardarCuentas();
  renderizarTabsCuentas();
  renderizarSugerenciasClientes(true);
});
elCuentaCliente.addEventListener("focus", () => renderizarSugerenciasClientes(true));
document.addEventListener("click", (e) => {
  if (!elCuentaClientesSug || elCuentaClientesSug.classList.contains("hidden")) return;
  if (e.target === elCuentaCliente || elCuentaClientesSug.contains(e.target)) return;
  elCuentaClientesSug.classList.add("hidden");
});
if (elBtnToggleFavoritosLista) {
  elBtnToggleFavoritosLista.addEventListener("click", () => {
    mostrarFavoritosLista = !mostrarFavoritosLista;
    if (mostrarFavoritosLista) elCuentaBuscar.value = "";
    renderizarSugerenciasCuenta();
  });
}
if (elBtnAbrirPegarLista) {
  elBtnAbrirPegarLista.addEventListener("click", abrirModalPegarCuentita);
}
if (elModalPegarCuentita) {
  document.getElementById("btn-cerrar-pegar-lista").addEventListener("click", () => elModalPegarCuentita.close());
  document.getElementById("btn-cancelar-pegar-lista").addEventListener("click", () => elModalPegarCuentita.close());
  elPegarListaTexto.addEventListener("input", procesarTextoPegarCuentita);
  document.getElementById("btn-limpiar-pegar-lista").addEventListener("click", () => {
    elPegarListaTexto.value = "";
    procesarTextoPegarCuentita();
    elPegarListaTexto.focus();
  });
  document.getElementById("btn-pegar-portapapeles").addEventListener("click", async () => {
    try {
      const txt = await navigator.clipboard.readText();
      if (!txt) {
        mostrarToast("El portapapeles está vacío");
        return;
      }
      elPegarListaTexto.value = txt;
      procesarTextoPegarCuentita();
      mostrarToast("Lista pegada");
    } catch (err) {
      elPegarListaTexto.focus();
      mostrarToast("Mantén presionado en el cuadro y toca Pegar");
    }
  });
  elBtnConfirmarPegarLista.addEventListener("click", confirmarPegarCuentita);
}
if (elBtnIrACobrar) {
  elBtnIrACobrar.addEventListener("click", () => {
    if (elCuentaResumenCard) {
      elCuentaResumenCard.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });
}
if (elBtnAbrirClientes) {
  elBtnAbrirClientes.addEventListener("click", () => cambiarVista("clientes"));
}
if (elBtnResumenClientes) {
  elBtnResumenClientes.addEventListener("click", () => cambiarVista("clientes"));
}

// Sección Clientes (vista completa v2.7.0)
if (elBtnToggleFormCliente) {
  elBtnToggleFormCliente.addEventListener("click", () => {
    if (elClientesFormCard && !elClientesFormCard.classList.contains("hidden") && !elSecClienteId.value) {
      cerrarFormClienteSeccion();
    } else {
      abrirFormClienteSeccion(null);
    }
  });
}
if (elBtnCerrarFormCliente) {
  elBtnCerrarFormCliente.addEventListener("click", cerrarFormClienteSeccion);
}
if (elBtnSecCancelarCliente) {
  elBtnSecCancelarCliente.addEventListener("click", cerrarFormClienteSeccion);
}
if (elBtnClientesFiadoPasado) {
  elBtnClientesFiadoPasado.addEventListener("click", () => abrirModalFiadoPasado(""));
}
if (elFormClienteSeccion) {
  elFormClienteSeccion.addEventListener("submit", guardarClienteSeccion);
}
if (elClientesSecBuscar) {
  elClientesSecBuscar.addEventListener("input", renderizarSeccionClientes);
}
if (elClientesSecOrden) {
  elClientesSecOrden.addEventListener("change", renderizarSeccionClientes);
}

// Detalle de venta / Fiado
document.getElementById("btn-cerrar-detalle-venta").addEventListener("click", () => {
  ventaDetalleActualId = null;
  elModalDetalleVenta.close();
});
elModalDetalleVenta.addEventListener("close", () => {
  ventaDetalleActualId = null;
});
elDetalleAbonarBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    if (!ventaDetalleActualId) return;
    const monto = parseFloat(elDetalleAbonoMonto ? elDetalleAbonoMonto.value : "");
    if (Number.isNaN(monto) || monto <= 0) {
      mostrarToast("Escribe cuánto está abonando");
      if (elDetalleAbonoMonto) elDetalleAbonoMonto.focus();
      return;
    }
    registrarAbonoFiado(ventaDetalleActualId, monto, btn.dataset.detalleAbonar);
  });
});
elDetallePagarBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    if (!ventaDetalleActualId) return;
    marcarFiadoPagado(ventaDetalleActualId, btn.dataset.detallePagar);
  });
});
if (elBtnDetalleVentaEditar) {
  elBtnDetalleVentaEditar.addEventListener("click", () => {
    if (!ventaDetalleActualId) return;
    abrirModalEditarVenta(ventaDetalleActualId);
  });
}
if (elModalEditarVenta) {
  document.getElementById("btn-cerrar-editar-venta").addEventListener("click", () => elModalEditarVenta.close());
  document.getElementById("btn-cancelar-editar-venta").addEventListener("click", () => elModalEditarVenta.close());
  if (elBtnEditarVentaAddItem) {
    elBtnEditarVentaAddItem.addEventListener("click", () => {
      itemsEditandoVenta.push({
        id: generarId(),
        productoId: null,
        nombre: "",
        cantidad: 1,
        precio: 0,
        esHelada: false,
        stockDescontado: false
      });
      renderizarItemsEditarVenta(true);
    });
  }
  if (elEditarVentaDescuento) {
    elEditarVentaDescuento.addEventListener("input", actualizarPreviewEditarVenta);
  }
  if (elFormEditarVenta) {
    elFormEditarVenta.addEventListener("submit", guardarEdicionVenta);
  }
}
elBtnDetalleVentaWa.addEventListener("click", () => {
  if (!ventaDetalleActualId) return;
  const venta = ventas.find((v) => v.id === ventaDetalleActualId);
  if (venta) recordarFiadoWhatsApp(venta);
});
elBtnDetalleVentaAnular.addEventListener("click", () => {
  if (!ventaDetalleActualId) return;
  anularVenta(ventaDetalleActualId);
});

// Clientes registrados
document.getElementById("btn-cerrar-clientes").addEventListener("click", () => {
  clienteDetalleActualId = null;
  elModalClientes.close();
});
elModalClientes.addEventListener("close", () => {
  clienteDetalleActualId = null;
});
elFormCliente.addEventListener("submit", guardarClienteFormulario);
elBtnCancelarEdicionCliente.addEventListener("click", limpiarFormCliente);
elClientesBuscar.addEventListener("input", renderizarListaClientes);
if (elBtnClienteVolver) {
  elBtnClienteVolver.addEventListener("click", mostrarListaClientesVista);
}
if (elBtnClienteDetalleUsar) {
  elBtnClienteDetalleUsar.addEventListener("click", () => {
    const cli = clientes.find((c) => c.id === clienteDetalleActualId);
    if (!cli) return;
    cuentaActiva().cliente = cli.nombre;
    guardarCuentas();
    elModalClientes.close();
    cambiarVista("lista");
    renderizarListaCuenta();
    mostrarToast(`Cliente seleccionado: ${cli.nombre}`);
  });
}
if (elBtnClienteDetalleWa) {
  elBtnClienteDetalleWa.addEventListener("click", () => {
    const cli = clientes.find((c) => c.id === clienteDetalleActualId);
    if (cli) recordarDeudaTotalClienteWhatsApp(cli);
  });
}
elClienteAbonarBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    if (!clienteDetalleActualId) return;
    const monto = parseFloat(elClienteAbonoMonto ? elClienteAbonoMonto.value : "");
    abonarFiadosCliente(clienteDetalleActualId, monto, btn.dataset.clienteAbonar);
  });
});
elClienteCobrarTodoBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    if (!clienteDetalleActualId) return;
    cobrarTodosFiadosCliente(clienteDetalleActualId, btn.dataset.clienteCobrarTodo);
  });
});

elCuentaBuscar.addEventListener("input", renderizarSugerenciasCuenta);
elCuentaDescTipo.addEventListener("change", () => {
  cuentaActiva().descuentoTipo = elCuentaDescTipo.value;
  guardarCuentas();
  renderizarListaCuenta();
});
elCuentaDescValor.addEventListener("input", () => {
  cuentaActiva().descuentoValor = Math.max(0, parseFloat(elCuentaDescValor.value) || 0);
  guardarCuentas();
  renderizarListaCuenta();
});
elCuentaMetodos.forEach((btn) => {
  btn.addEventListener("click", () => {
    cuentaActiva().metodoPago = btn.dataset.pay;
    guardarCuentas();
    renderizarListaCuenta();
  });
});
elCuentaPagoCon.addEventListener("input", () => {
  cuentaActiva().pagoCon = elCuentaPagoCon.value;
  guardarCuentas();
  actualizarVuelto();
});
if (elCuentaAbonoInicial) {
  elCuentaAbonoInicial.addEventListener("input", () => {
    cuentaActiva().abonoInicial = elCuentaAbonoInicial.value;
    guardarCuentas();
    actualizarVuelto();
  });
}
if (elCuentaAbonoMetodo) {
  elCuentaAbonoMetodo.addEventListener("change", () => {
    cuentaActiva().abonoMetodo = elCuentaAbonoMetodo.value;
    guardarCuentas();
  });
}
if (elCuentaFechaCustom) {
  elCuentaFechaCustom.addEventListener("change", () => {
    cuentaActiva().fechaCustom = elCuentaFechaCustom.value;
    guardarCuentas();
    renderizarListaCuenta();
  });
}
if (elCuentaHoraCustom) {
  elCuentaHoraCustom.addEventListener("change", () => {
    cuentaActiva().horaCustom = elCuentaHoraCustom.value;
    guardarCuentas();
    renderizarListaCuenta();
  });
}
if (elBtnLimpiarFechaCuenta) {
  elBtnLimpiarFechaCuenta.addEventListener("click", () => {
    cuentaActiva().fechaCustom = "";
    cuentaActiva().horaCustom = "";
    guardarCuentas();
    renderizarListaCuenta();
    if (elCuentaFechaBox) elCuentaFechaBox.open = false;
  });
}
elFormItemManual.addEventListener("submit", agregarItemManualACuenta);

// Resumen
elResumenPeriodoBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    periodoResumen = btn.dataset.period || "hoy";
    renderizarResumen();
  });
});
elTopSortBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    ordenMasVendidos = btn.dataset.topSort || "unidades";
    renderizarResumen();
  });
});
document.getElementById("btn-limpiar-ventas-hoy").addEventListener("click", limpiarVentasHoy);
document.getElementById("btn-reponer-whatsapp").addEventListener("click", compartirPedidoReposicion);

// Ajustes / Importar / Exportar
elFormAjustes.addEventListener("submit", guardarAjustesFormulario);
document.getElementById("btn-copiar-lista").addEventListener("click", copiarListaPublica);
document.getElementById("btn-plantilla-csv").addEventListener("click", descargarPlantillaCSV);
document.getElementById("btn-exportar-csv").addEventListener("click", exportarCSV);
document.getElementById("btn-exportar-json").addEventListener("click", exportarJSON);
document.getElementById("btn-restaurar").addEventListener("click", restaurarEjemplos);
document.getElementById("btn-vaciar-catalogo").addEventListener("click", vaciarCatalogo);
elInputRespaldoJson.addEventListener("change", restaurarRespaldoJSON);

elInputArchivo.addEventListener("change", manejarArchivoImportar);
elInputNotas.addEventListener("input", manejarNotasImportar);
elModoImportar.addEventListener("change", () => {
  actualizarVisibilidadModoStock();
  if (productosPendientesImportar.length > 0) {
    actualizarEstadoImportacion(productosPendientesImportar);
  }
});
if (elModoStockImportar) {
  elModoStockImportar.addEventListener("change", () => {
    if (productosPendientesImportar.length > 0) {
      actualizarEstadoImportacion(productosPendientesImportar);
    }
  });
}
elFormImportar.addEventListener("submit", confirmarImportacion);
elTabBtns.forEach((btn) => {
  btn.addEventListener("click", () => cambiarTabImportar(btn.dataset.tab));
});

// Eventos v3.0.0: Respaldo, Pago mixto, Caja diaria y Ticket PNG/Imprimir
if (elBtnBannerRespaldo) {
  elBtnBannerRespaldo.addEventListener("click", exportarJSON);
}
if (elBtnBannerRespaldoCerrar) {
  elBtnBannerRespaldoCerrar.addEventListener("click", () => {
    posponerAvisoRespaldo();
    actualizarEstadoRespaldoUI();
  });
}

if (elCuentaMixtoM1) {
  elCuentaMixtoM1.addEventListener("change", () => {
    const c = cuentaActiva();
    c.mixtoM1 = elCuentaMixtoM1.value;
    if (c.mixtoM1 === c.mixtoM2) {
      c.mixtoM2 = METODOS_BASE.find((m) => m !== c.mixtoM1) || "Efectivo";
      if (elCuentaMixtoM2) elCuentaMixtoM2.value = c.mixtoM2;
    }
    guardarCuentas();
    actualizarVuelto();
  });
}
if (elCuentaMixtoV1) {
  elCuentaMixtoV1.addEventListener("input", () => {
    cuentaActiva().mixtoV1 = elCuentaMixtoV1.value;
    guardarCuentas();
    actualizarVuelto();
  });
}
if (elCuentaMixtoM2) {
  elCuentaMixtoM2.addEventListener("change", () => {
    const c = cuentaActiva();
    c.mixtoM2 = elCuentaMixtoM2.value;
    if (c.mixtoM2 === c.mixtoM1) {
      c.mixtoM1 = METODOS_BASE.find((m) => m !== c.mixtoM2) || "Yape";
      if (elCuentaMixtoM1) elCuentaMixtoM1.value = c.mixtoM1;
    }
    guardarCuentas();
    actualizarVuelto();
  });
}
if (elCuentaMixtoV2) {
  elCuentaMixtoV2.addEventListener("input", () => {
    cuentaActiva().mixtoV2 = elCuentaMixtoV2.value;
    guardarCuentas();
    actualizarVuelto();
  });
}

if (elBtnCuentaTicketPng) {
  elBtnCuentaTicketPng.addEventListener("click", compartirTicketCuentaPNG);
}
if (elBtnDetalleVentaTicket) {
  elBtnDetalleVentaTicket.addEventListener("click", () => {
    if (ventaDetalleActualId) compartirTicketVentaPNG(ventaDetalleActualId);
  });
}
if (elBtnCerrarTicket && elModalTicket) {
  elBtnCerrarTicket.addEventListener("click", () => elModalTicket.close());
  elModalTicket.addEventListener("close", limpiarVistaPreviaTicket);
}
if (elBtnTicketCompartir) {
  elBtnTicketCompartir.addEventListener("click", async () => {
    if (!ticketActualBlob || !ticketActualDatos) return;
    const res = await compartirTicketBlob(ticketActualBlob, ticketActualDatos);
    if (res === "downloaded") mostrarToast("Ticket guardado en tus descargas");
    else if (res === "shared") mostrarToast("Ticket compartido");
  });
}
if (elBtnTicketGuardar) {
  elBtnTicketGuardar.addEventListener("click", async () => {
    if (!ticketActualBlob || !ticketActualDatos) return;
    await descargarTicketBlob(ticketActualBlob, ticketActualDatos);
    mostrarToast("Foto del ticket guardada");
  });
}
if (elBtnTicketImprimir) {
  elBtnTicketImprimir.addEventListener("click", () => {
    if (!ticketActualDatos) return;
    const ok = imprimirTicket(ticketActualDatos);
    if (!ok) mostrarToast("Activa las ventanas emergentes para imprimir");
  });
}

if (elCajaFechaInput) {
  elCajaFechaInput.addEventListener("change", () => {
    if (elCajaFechaInput.value) {
      fechaCajaActual = elCajaFechaInput.value;
      renderizarCajaDiaria();
    }
  });
}
if (elBtnGuardarApertura) {
  elBtnGuardarApertura.addEventListener("click", guardarAperturaCaja);
}
if (elFormNuevoGasto) {
  elFormNuevoGasto.addEventListener("submit", agregarGastoCaja);
}
if (elBtnGuardarArqueo) {
  elBtnGuardarArqueo.addEventListener("click", guardarArqueoCaja);
}
if (elBtnCajaWhatsapp) {
  elBtnCajaWhatsapp.addEventListener("click", compartirCierreCajaWhatsApp);
}

// --- Actualizaciones PWA (igual que FinanzasBI / PrestaControl) ---
const APP_VERSION = "3.0.2";
const elUpdateBanner = document.getElementById("update-banner");
const elHeaderUpdateDot = document.getElementById("header-update-dot");
const elBtnBannerActualizar = document.getElementById("btn-banner-actualizar");
const elBtnBuscarActualizacion = document.getElementById("btn-buscar-actualizacion");
const elAjusteUpdateEstado = document.getElementById("ajuste-update-estado");
const elAjusteVersionPill = document.getElementById("ajuste-version-pill");
const elAjusteAppInfo = document.getElementById("ajuste-app-info");

// Limpiar parámetro ?u= usado al forzar actualización
if (window.location.search.includes("u=")) {
  try {
    const cleanUrl = new URL(window.location.href);
    cleanUrl.searchParams.delete("u");
    window.history.replaceState({}, "", cleanUrl.pathname + cleanUrl.search + cleanUrl.hash);
  } catch (err) {}
}

function actualizarInfoVersion() {
  if (elAjusteVersionPill) elAjusteVersionPill.textContent = `v${APP_VERSION}`;
  if (elAjusteAppInfo) {
    const estadoRed = navigator.onLine ? "En línea" : "Sin conexión";
    elAjusteAppInfo.textContent = `PrecioTienda v${APP_VERSION} · ${estadoRed}`;
  }
}

function mostrarActualizacionDisponible() {
  if (elUpdateBanner) elUpdateBanner.classList.remove("hidden");
  if (elHeaderUpdateDot) elHeaderUpdateDot.classList.remove("hidden");
  if (elAjusteUpdateEstado) {
    elAjusteUpdateEstado.textContent = "Hay una nueva actualización lista para instalar.";
    elAjusteUpdateEstado.className = "help-text profit-positive";
  }
}

async function buscarEInstalarActualizacion() {
  if (!navigator.onLine) {
    mostrarToast("Sin conexión. Conéctate para buscar actualizaciones.");
    if (elAjusteUpdateEstado) {
      elAjusteUpdateEstado.textContent = "Sin conexión a internet.";
    }
    return;
  }

  if (elBtnBuscarActualizacion) {
    elBtnBuscarActualizacion.disabled = true;
  }
  if (elAjusteUpdateEstado) {
    elAjusteUpdateEstado.textContent = "Limpiando caché y descargando última versión...";
  }

  if ("serviceWorker" in navigator) {
    try {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister()));
    } catch (err) {}
  }

  if ("caches" in window) {
    try {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    } catch (err) {}
  }

  const nextUrl = new URL(window.location.href);
  nextUrl.searchParams.set("u", String(Date.now()));
  window.location.replace(nextUrl.toString());
}

if (elBtnBuscarActualizacion) {
  elBtnBuscarActualizacion.addEventListener("click", buscarEInstalarActualizacion);
}
if (elBtnBannerActualizar) {
  elBtnBannerActualizar.addEventListener("click", buscarEInstalarActualizacion);
}
window.addEventListener("online", actualizarInfoVersion);
window.addEventListener("offline", actualizarInfoVersion);

// Service Worker PWA + detección automática de actualizaciones
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./sw.js")
      .then((reg) => {
        if (reg.waiting) {
          mostrarActualizacionDisponible();
        }
        reg.addEventListener("updatefound", () => {
          const installing = reg.installing;
          if (!installing) return;
          installing.addEventListener("statechange", () => {
            if (installing.state === "installed" && navigator.serviceWorker.controller) {
              mostrarActualizacionDisponible();
            }
          });
        });
        reg.update().catch(() => {});
      })
      .catch(() => {});
  });
}

actualizarInfoVersion();
aplicarTema(obtenerPreferenciaTema());
renderizarTodo();
