// Generador de Ticket visual (PNG en Canvas 100% offline) e impresión de comprobante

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
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.lineTo(x2, y);
  ctx.stroke();
  ctx.restore();
}

/**
 * Genera un Blob PNG de alta nitidez (estilo boleta/ticket) para compartir por WhatsApp o descargar.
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

  const width = 460;
  const padX = 28;
  const innerW = width - padX * 2;
  const scale = 2;

  // Canvas temporal para medir líneas
  const measureCanvas = document.createElement("canvas");
  const mctx = measureCanvas.getContext("2d");
  mctx.font = "600 15px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";

  const itemLayouts = items.map((it) => {
    const cantTxt = it.cantidadTexto || formatearCantidad(it.cantidad);
    const titulo = `${cantTxt} × ${it.nombre}`;
    const precioTxt = formatearPrecio(it.subtotal);
    const precioW = mctx.measureText(precioTxt).width + 14;
    const wrapped = envolverTexto(mctx, titulo, Math.max(140, innerW - precioW));
    const sublinea =
      Number(it.cantidad) !== 1 && it.precio !== undefined
        ? `${formatearPrecio(it.precio)} c/u`
        : "";
    return { wrapped, precioTxt, sublinea };
  });

  // Calcular altura exacta
  let height = 36; // margen superior + acento
  height += 32; // nombre tienda
  height += 20; // subtítulo "NOTA DE VENTA"
  height += 20; // divisor
  height += 24; // cliente
  if (fechaTexto) height += 20;
  height += 22; // método de pago
  height += 20; // divisor
  height += 22; // encabezados
  itemLayouts.forEach((l) => {
    height += l.wrapped.length * 20 + (l.sublinea ? 16 : 0) + 10;
  });
  height += 18; // divisor
  if (descuento > 0) {
    height += 22; // subtotal
    height += 22; // descuento
  }
  height += 40; // total destacado
  if (esFiadoPendiente || abonado > 0) {
    if (abonado > 0) height += 22;
    if (saldoPendiente > 0) height += 26;
  }
  height += 22; // divisor
  height += 34; // pie de página

  const canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);

  // Fondo blanco con bordes suaves
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);

  // Franja superior amatista
  ctx.fillStyle = "#9333ea";
  ctx.fillRect(0, 0, width, 8);

  let y = 38;

  // Encabezado tienda
  ctx.fillStyle = "#0f172a";
  ctx.font = "800 22px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(nombreTienda, width / 2, y);
  y += 22;

  ctx.fillStyle = "#64748b";
  ctx.font = "600 12px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
  ctx.fillText("NOTA DE VENTA / CUENTITA", width / 2, y);
  y += 16;

  dibujarLineaPunteada(ctx, padX, width - padX, y);
  y += 24;

  // Metadatos
  ctx.textAlign = "left";
  ctx.fillStyle = "#0f172a";
  ctx.font = "700 15px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
  ctx.fillText(`Cliente: ${cliente}`, padX, y);
  y += 20;

  if (fechaTexto) {
    ctx.fillStyle = "#475569";
    ctx.font = "500 13px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    ctx.fillText(`Fecha: ${fechaTexto}`, padX, y);
    y += 20;
  }

  ctx.fillStyle = esFiadoPendiente ? "#b91c1c" : "#6d28d9";
  ctx.font = "600 13px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
  ctx.fillText(`Pago: ${metodoTexto}`, padX, y);
  y += 16;

  dibujarLineaPunteada(ctx, padX, width - padX, y);
  y += 22;

  // Cabecera tabla
  ctx.fillStyle = "#64748b";
  ctx.font = "700 12px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
  ctx.fillText("PRODUCTO", padX, y);
  ctx.textAlign = "right";
  ctx.fillText("IMPORTE", width - padX, y);
  y += 18;

  // Ítems
  itemLayouts.forEach((l) => {
    ctx.textAlign = "left";
    ctx.fillStyle = "#0f172a";
    ctx.font = "600 15px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    l.wrapped.forEach((line, idx) => {
      ctx.fillText(line, padX, y + idx * 20);
    });
    ctx.textAlign = "right";
    ctx.font = "700 15px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    ctx.fillText(l.precioTxt, width - padX, y);
    y += l.wrapped.length * 20;

    if (l.sublinea) {
      ctx.textAlign = "left";
      ctx.fillStyle = "#64748b";
      ctx.font = "500 12px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillText(l.sublinea, padX, y - 2);
      y += 16;
    }
    y += 10;
  });

  dibujarLineaPunteada(ctx, padX, width - padX, y);
  y += 20;

  // Subtotal y descuento
  if (descuento > 0) {
    ctx.font = "500 14px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    ctx.fillStyle = "#475569";
    ctx.textAlign = "left";
    ctx.fillText("Subtotal", padX, y);
    ctx.textAlign = "right";
    ctx.fillText(formatearPrecio(subtotal), width - padX, y);
    y += 22;

    ctx.fillStyle = "#16a34a";
    ctx.textAlign = "left";
    ctx.fillText("Descuento", padX, y);
    ctx.textAlign = "right";
    ctx.fillText(`-${formatearPrecio(descuento)}`, width - padX, y);
    y += 22;
  }

  // Total
  ctx.fillStyle = "#0f172a";
  ctx.font = "800 21px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("TOTAL", padX, y + 6);
  ctx.fillStyle = "#9333ea";
  ctx.textAlign = "right";
  ctx.fillText(formatearPrecio(total), width - padX, y + 6);
  y += 32;

  // Abonos / Saldo
  if (abonado > 0) {
    ctx.fillStyle = "#15803d";
    ctx.font = "600 14px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("Abonado", padX, y);
    ctx.textAlign = "right";
    ctx.fillText(formatearPrecio(abonado), width - padX, y);
    y += 22;
  }

  if (saldoPendiente > 0) {
    ctx.fillStyle = "#dc2626";
    ctx.font = "800 16px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("SALDO PENDIENTE", padX, y);
    ctx.textAlign = "right";
    ctx.fillText(formatearPrecio(saldoPendiente), width - padX, y);
    y += 24;
  }

  dibujarLineaPunteada(ctx, padX, width - padX, y);
  y += 24;

  // Pie
  ctx.textAlign = "center";
  ctx.fillStyle = "#64748b";
  ctx.font = "600 13px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
  ctx.fillText("¡Gracias por su preferencia!", width / 2, y);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("No se pudo generar el ticket PNG"));
    }, "image/png");
  });
}

export async function compartirODescargarTicketPNG(datos) {
  const blob = await generarTicketPNGBlob(datos);
  const slug = String(datos.cliente || "cliente")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 24) || "cliente";
  const nombreArchivo = `ticket-${slug}.png`;

  try {
    const file = new File([blob], nombreArchivo, { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        title: `Ticket ${datos.nombreTienda || "PrecioTienda"}`,
        text: `Nota de venta - ${datos.cliente || "Cliente"}`,
        files: [file]
      });
      return "shared";
    }
  } catch (err) {
    if (err && err.name === "AbortError") return "cancelled";
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nombreArchivo;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return "downloaded";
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

  const win = window.open("", "_blank", "width=380,height=640");
  if (!win) return false;

  const filas = items
    .map((it) => {
      const cantTxt = it.cantidadTexto || formatearCantidad(it.cantidad);
      return `<tr>
        <td>${escaparHTML(cantTxt)} × ${escaparHTML(it.nombre)}</td>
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
  @page { margin: 6mm; }
  body { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; width: 76mm; max-width: 100%; margin: 0 auto; color: #111; font-size: 12px; }
  h1 { font-size: 16px; text-align: center; margin: 0 0 2px; }
  .sub { text-align: center; font-size: 11px; color: #555; margin-bottom: 8px; }
  .sep { border-top: 1px dashed #666; margin: 8px 0; }
  .meta { line-height: 1.45; }
  table { width: 100%; border-collapse: collapse; }
  td { padding: 3px 0; vertical-align: top; }
  .r { text-align: right; white-space: nowrap; padding-left: 8px; }
  .tot { font-size: 15px; font-weight: 700; }
  .foot { text-align: center; margin-top: 10px; font-size: 11px; }
</style>
</head>
<body>
  <h1>${escaparHTML(nombreTienda)}</h1>
  <div class="sub">NOTA DE VENTA</div>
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
    ${saldoPendiente > 0 ? `<tr class="tot"><td>SALDO</td><td class="r">${escaparHTML(formatearPrecio(saldoPendiente))}</td></tr>` : ""}
  </table>
  <div class="sep"></div>
  <div class="foot">¡Gracias por su preferencia!</div>
  <script>window.onload = function(){ window.print(); };</script>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
  return true;
}
