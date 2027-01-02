// Generador de Ticket vertical estilo boleta de tienda (100% offline con Canvas) e impresión

function envolverTexto(ctx, texto, maxWidth) {
  const palabras = String(texto || "").split(/\s+/).filter(Boolean);
  if (palabras.length === 0) return [""];
  const lineas = [];
  let actual = palabras[0];
  for (let i = 1; i < palabras.length; i++) {
    const prueba = `${actual} ${palabras[i]}`;
    if (ctx.measureText(prueba).width <= maxWidth) {
      actual = prueba;
    } else {
      lineas.push(actual);
      actual = palabras[i];
    }
  }
  lineas.push(actual);
  return lineas;
}

function dibujarLineaPunteada(ctx, x1, x2, y) {
  ctx.save();
  ctx.strokeStyle = "#94a3b8";
  ctx.lineWidth = 1.25;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.lineTo(x2, y);
  ctx.stroke();
  ctx.restore();
}

function dibujarPapelTicket(ctx, x, y, w, h) {
  const diente = 10;
  const altoDiente = 6;
  const pasos = Math.floor(w / diente);
  const pasoReal = w / pasos;

  ctx.save();
  ctx.shadowColor = "rgba(15, 23, 42, 0.14)";
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = "#ffffff";

  ctx.beginPath();
  // Borde superior dentado estilo papel térmico
  ctx.moveTo(x, y + altoDiente);
  for (let i = 0; i < pasos; i++) {
    const xMid = x + i * pasoReal + pasoReal / 2;
    const xNext = x + (i + 1) * pasoReal;
    ctx.lineTo(xMid, y);
    ctx.lineTo(xNext, y + altoDiente);
  }
  // Lado derecho
  ctx.lineTo(x + w, y + h - altoDiente);
  // Borde inferior dentado
  for (let i = pasos; i > 0; i--) {
    const xMid = x + i * pasoReal - pasoReal / 2;
    const xPrev = x + (i - 1) * pasoReal;
    ctx.lineTo(xMid, y + h);
    ctx.lineTo(xPrev, y + h - altoDiente);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Genera un Blob PNG vertical y angosto estilo ticket de tienda (58mm/80mm).
 */
export async function generarTicketPNGBlob(datos) {
  const {
    nombreTienda = "PrecioTienda",
    cliente = "Cliente",
    fechaTexto = "",
    metodoTexto = "Efectivo",
    items = [],
    subtotal = 0,
    descuento = 0,
    total = 0,
    abonado = 0,
    saldoPendiente = 0,
    esFiadoPendiente = false,
    formatearPrecio = (v) => `S/ ${Number(v || 0).toFixed(2)}`,
    formatearCantidad = (v) => String(v)
  } = datos || {};

  // Formato angosto y vertical como un ticket real de bodega
  const outerPadX = 16;
  const outerPadY = 18;
  const paperW = 304;
  const width = paperW + outerPadX * 2; // 336px total (angosto)
  const padX = 20;
  const innerW = paperW - padX * 2;
  const scale = 2;

  const fontSans = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
  const fontMono = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

  // Canvas temporal para medir líneas
  const measureCanvas = document.createElement("canvas");
  const mctx = measureCanvas.getContext("2d");

  mctx.font = `800 20px ${fontSans}`;
  const tituloLineas = envolverTexto(mctx, nombreTienda.toUpperCase(), innerW);

  mctx.font = `600 13px ${fontSans}`;
  const pagoLineas = envolverTexto(mctx, `Pago: ${metodoTexto}`, innerW);

  mctx.font = `600 14px ${fontSans}`;
  const itemLayouts = items.map((it) => {
    const cantTxt = it.cantidadTexto || formatearCantidad(it.cantidad);
    const titulo = `${cantTxt} x ${it.nombre}`;
    const precioTxt = formatearPrecio(it.subtotal);
    const precioW = mctx.measureText(precioTxt).width + 10;
    const wrapped = envolverTexto(mctx, titulo, Math.max(120, innerW - precioW));
    const sublinea =
      Number(it.cantidad) !== 1 && it.precio !== undefined
        ? `${formatearPrecio(it.precio)} c/u`
        : "";
    return { wrapped, precioTxt, sublinea };
  });

  // Calcular altura del papel
  let contentH = 26; // margen superior tras dientes
  contentH += tituloLineas.length * 24 + 4;
  contentH += 18; // "TICKET DE VENTA"
  contentH += 18; // divisor
  contentH += 20; // cliente
  if (fechaTexto) contentH += 18;
  contentH += pagoLineas.length * 18 + 6;
  contentH += 16; // divisor
  contentH += 20; // cabecera CANT/PRODUCTO - IMPORTE

  itemLayouts.forEach((l) => {
    contentH += l.wrapped.length * 19 + (l.sublinea ? 15 : 0) + 10;
  });

  contentH += 18; // divisor
  if (descuento > 0) {
    contentH += 20;
    contentH += 20;
  }
  contentH += 34; // TOTAL grande
  if (abonado > 0) contentH += 20;
  if (saldoPendiente > 0) contentH += 24;
  contentH += 20; // divisor
  contentH += 44; // pie de página + margen inferior

  // Altura mínima vertical para que incluso con 1 o 2 productos se vea como un ticket alargado
  const minPaperH = 440;
  const paperH = Math.max(minPaperH, contentH);
  const extraSpace = Math.max(0, paperH - contentH);
  const height = paperH + outerPadY * 2;

  const canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);

  // Fondo suave alrededor del ticket de papel
  ctx.fillStyle = "#e2e8f0";
  ctx.fillRect(0, 0, width, height);

  // Dibujar papel del ticket con bordes dentados
  dibujarPapelTicket(ctx, outerPadX, outerPadY, paperW, paperH);

  const leftX = outerPadX + padX;
  const rightX = outerPadX + paperW - padX;
  const centerX = outerPadX + paperW / 2;

  let y = outerPadY + 34;

  // Nombre de la tienda
  ctx.fillStyle = "#0f172a";
  ctx.font = `800 20px ${fontSans}`;
  ctx.textAlign = "center";
  tituloLineas.forEach((line) => {
    ctx.fillText(line, centerX, y);
    y += 24;
  });

  ctx.fillStyle = "#64748b";
  ctx.font = `700 11px ${fontMono}`;
  ctx.fillText("TICKET DE VENTA", centerX, y);
  y += 14;

  dibujarLineaPunteada(ctx, leftX, rightX, y);
  y += 20;

  // Datos del cliente y fecha
  ctx.textAlign = "left";
  ctx.fillStyle = "#0f172a";
  ctx.font = `700 14px ${fontSans}`;
  ctx.fillText(`Cliente: ${cliente}`, leftX, y);
  y += 19;

  if (fechaTexto) {
    ctx.fillStyle = "#475569";
    ctx.font = `500 12px ${fontMono}`;
    ctx.fillText(`Fecha: ${fechaTexto}`, leftX, y);
    y += 18;
  }

  ctx.fillStyle = esFiadoPendiente ? "#b91c1c" : "#6d28d9";
  ctx.font = `600 13px ${fontSans}`;
  pagoLineas.forEach((line) => {
    ctx.fillText(line, leftX, y);
    y += 18;
  });
  y += 2;

  dibujarLineaPunteada(ctx, leftX, rightX, y);
  y += 18;

  // Encabezado de columnas
  ctx.fillStyle = "#64748b";
  ctx.font = `700 11px ${fontMono}`;
  ctx.textAlign = "left";
  ctx.fillText("CANT / PRODUCTO", leftX, y);
  ctx.textAlign = "right";
  ctx.fillText("IMPORTE", rightX, y);
  y += 18;

  // Lista de productos
  itemLayouts.forEach((l) => {
    ctx.textAlign = "left";
    ctx.fillStyle = "#0f172a";
    ctx.font = `600 14px ${fontSans}`;
    l.wrapped.forEach((line, idx) => {
      ctx.fillText(line, leftX, y + idx * 19);
    });
    ctx.textAlign = "right";
    ctx.font = `700 14px ${fontMono}`;
    ctx.fillText(l.precioTxt, rightX, y);
    y += l.wrapped.length * 19;

    if (l.sublinea) {
      ctx.textAlign = "left";
      ctx.fillStyle = "#64748b";
      ctx.font = `500 11.5px ${fontMono}`;
      ctx.fillText(l.sublinea, leftX, y - 2);
      y += 15;
    }
    y += 10;
  });

  // Espacio respirable antes del total cuando son pocos productos
  y += Math.round(extraSpace * 0.55);

  dibujarLineaPunteada(ctx, leftX, rightX, y);
  y += 20;

  if (descuento > 0) {
    ctx.font = `500 13px ${fontSans}`;
    ctx.fillStyle = "#475569";
    ctx.textAlign = "left";
    ctx.fillText("Subtotal", leftX, y);
    ctx.textAlign = "right";
    ctx.font = `600 13px ${fontMono}`;
    ctx.fillText(formatearPrecio(subtotal), rightX, y);
    y += 20;

    ctx.fillStyle = "#15803d";
    ctx.font = `600 13px ${fontSans}`;
    ctx.textAlign = "left";
    ctx.fillText("Descuento", leftX, y);
    ctx.textAlign = "right";
    ctx.font = `700 13px ${fontMono}`;
    ctx.fillText(`-${formatearPrecio(descuento)}`, rightX, y);
    y += 20;
  }

  // Total destacado
  ctx.fillStyle = "#0f172a";
  ctx.font = `800 19px ${fontSans}`;
  ctx.textAlign = "left";
  ctx.fillText("TOTAL", leftX, y + 4);
  ctx.fillStyle = "#7e22ce";
  ctx.font = `800 20px ${fontMono}`;
  ctx.textAlign = "right";
  ctx.fillText(formatearPrecio(total), rightX, y + 4);
  y += 28;

  if (abonado > 0) {
    ctx.fillStyle = "#15803d";
    ctx.font = `600 13px ${fontSans}`;
    ctx.textAlign = "left";
    ctx.fillText("Abonado", leftX, y);
    ctx.textAlign = "right";
    ctx.font = `700 13px ${fontMono}`;
    ctx.fillText(formatearPrecio(abonado), rightX, y);
    y += 20;
  }

  if (saldoPendiente > 0) {
    ctx.fillStyle = "#dc2626";
    ctx.font = `800 15px ${fontSans}`;
    ctx.textAlign = "left";
    ctx.fillText("FALTA PAGAR", leftX, y);
    ctx.textAlign = "right";
    ctx.font = `800 15px ${fontMono}`;
    ctx.fillText(formatearPrecio(saldoPendiente), rightX, y);
    y += 22;
  }

  y += Math.round(extraSpace * 0.45);
  dibujarLineaPunteada(ctx, leftX, rightX, y);
  y += 24;

  // Pie del ticket
  ctx.textAlign = "center";
  ctx.fillStyle = "#475569";
  ctx.font = `600 13px ${fontSans}`;
  ctx.fillText("¡Gracias por su compra!", centerX, y);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("No se pudo generar el ticket"));
    }, "image/png");
  });
}

function nombreArchivoTicket(datos) {
  const slug =
    String((datos && datos.cliente) || "cliente")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 24) || "cliente";
  return `ticket-${slug}.png`;
}

export async function descargarTicketBlob(blob, datos) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nombreArchivoTicket(datos);
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function compartirTicketBlob(blob, datos) {
  const nombreArchivo = nombreArchivoTicket(datos);
  try {
    const file = new File([blob], nombreArchivo, { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        title: `Ticket ${datos.nombreTienda || "PrecioTienda"}`,
        text: `Ticket de compra - ${datos.cliente || "Cliente"}`,
        files: [file]
      });
      return "shared";
    }
  } catch (err) {
    if (err && err.name === "AbortError") return "cancelled";
  }

  await descargarTicketBlob(blob, datos);
  return "downloaded";
}

export async function compartirODescargarTicketPNG(datos) {
  const blob = await generarTicketPNGBlob(datos);
  return compartirTicketBlob(blob, datos);
}

function escaparHTML(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function imprimirTicket(datos) {
  const {
    nombreTienda = "PrecioTienda",
    cliente = "Cliente",
    fechaTexto = "",
    metodoTexto = "Efectivo",
    items = [],
    subtotal = 0,
    descuento = 0,
    total = 0,
    abonado = 0,
    saldoPendiente = 0,
    formatearPrecio = (v) => `S/ ${Number(v || 0).toFixed(2)}`,
    formatearCantidad = (v) => String(v)
  } = datos || {};

  const win = window.open("", "_blank", "width=340,height=640");
  if (!win) return false;

  const filas = items
    .map((it) => {
      const cantTxt = it.cantidadTexto || formatearCantidad(it.cantidad);
      return `<tr>
        <td>${escaparHTML(cantTxt)} x ${escaparHTML(it.nombre)}</td>
        <td class="r">${escaparHTML(formatearPrecio(it.subtotal))}</td>
      </tr>`;
    })
    .join("");

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8" />
<title>Ticket - ${escaparHTML(nombreTienda)}</title>
<style>
  @page { margin: 5mm; }
  body { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; width: 58mm; max-width: 100%; margin: 0 auto; color: #111; font-size: 12px; }
  h1 { font-size: 15px; text-align: center; margin: 0 0 2px; text-transform: uppercase; }
  .sub { text-align: center; font-size: 10px; color: #555; margin-bottom: 8px; }
  .sep { border-top: 1px dashed #666; margin: 8px 0; }
  .meta { line-height: 1.45; }
  table { width: 100%; border-collapse: collapse; }
  td { padding: 3px 0; vertical-align: top; }
  .r { text-align: right; white-space: nowrap; padding-left: 8px; }
  .tot { font-size: 14px; font-weight: 700; }
  .foot { text-align: center; margin-top: 10px; font-size: 11px; }
</style>
</head>
<body>
  <h1>${escaparHTML(nombreTienda)}</h1>
  <div class="sub">TICKET DE VENTA</div>
  <div class="sep"></div>
  <div class="meta">
    <div><strong>Cliente:</strong> ${escaparHTML(cliente)}</div>
    ${fechaTexto ? `<div><strong>Fecha:</strong> ${escaparHTML(fechaTexto)}</div>` : ""}
    <div><strong>Pago:</strong> ${escaparHTML(metodoTexto)}</div>
  </div>
  <div class="sep"></div>
  <table>${filas}</table>
  <div class="sep"></div>
  <table>
    ${descuento > 0 ? `<tr><td>Subtotal</td><td class="r">${escaparHTML(formatearPrecio(subtotal))}</td></tr>` : ""}
    ${descuento > 0 ? `<tr><td>Descuento</td><td class="r">-${escaparHTML(formatearPrecio(descuento))}</td></tr>` : ""}
    <tr class="tot"><td>TOTAL</td><td class="r">${escaparHTML(formatearPrecio(total))}</td></tr>
    ${abonado > 0 ? `<tr><td>Abonado</td><td class="r">${escaparHTML(formatearPrecio(abonado))}</td></tr>` : ""}
    ${saldoPendiente > 0 ? `<tr class="tot"><td>FALTA PAGAR</td><td class="r">${escaparHTML(formatearPrecio(saldoPendiente))}</td></tr>` : ""}
  </table>
  <div class="sep"></div>
  <div class="foot">¡Gracias por su compra!</div>
  <script>window.onload = function(){ window.print(); };</script>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
  return true;
}
