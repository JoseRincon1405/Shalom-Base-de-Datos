import PDFDocument from "pdfkit";

import type { DashboardData } from "@/lib/data";
import { APP_NAME, METODO_PAGO_LABELS } from "@/lib/constants";
import type { MetodoPago, ReporteDTO, VentaDTO } from "@/lib/types";
import {
  formatDateTime,
  formatQuantity,
  formatUSD,
  formatVES,
} from "@/lib/utils";

const PAGE_WIDTH = 612;
const PAGE_HEIGHT = 792;
const MARGIN = 42;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;
const CONTENT_BOTTOM = PAGE_HEIGHT - MARGIN - 40;
const FOOTER_Y = PAGE_HEIGHT - MARGIN - 16;

const INK = "#111827";
const MUTED = "#6B7280";
const LINE = "#E5E7EB";
const ACCENT = "#B4862C";
const ACCENT_SOFT = "#FBF5E8";

type PdfDoc = PDFKit.PDFDocument;

type TableColumn = {
  label: string;
  x: number;
  width: number;
  align?: "left" | "right";
};

function createDocument(title: string): PdfDoc {
  return new PDFDocument({
    size: "LETTER",
    margin: MARGIN,
    info: { Title: title, Author: APP_NAME },
  });
}

function drawFooters(doc: PdfDoc, title: string) {
  const { start, count } = doc.bufferedPageRange();

  for (let index = 0; index < count; index += 1) {
    doc.switchToPage(start + index);

    doc
      .moveTo(MARGIN, FOOTER_Y - 10)
      .lineTo(PAGE_WIDTH - MARGIN, FOOTER_Y - 10)
      .lineWidth(0.5)
      .strokeColor(LINE)
      .stroke();

    doc
      .font("Helvetica")
      .fontSize(8)
      .fillColor(MUTED)
      .text(`${APP_NAME} · ${title}`, MARGIN, FOOTER_Y, {
        width: CONTENT_WIDTH - 100,
      });

    doc
      .font("Helvetica")
      .fontSize(8)
      .fillColor(MUTED)
      .text(`Página ${index + 1} de ${count}`, PAGE_WIDTH - MARGIN - 90, FOOTER_Y, {
        width: 90,
        align: "right",
      });
  }
}

function toBuffer(doc: PdfDoc): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];

    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    doc.end();
  });
}

function paymentLabel(metodoPago: MetodoPago): string {
  return METODO_PAGO_LABELS[metodoPago] ?? String(metodoPago);
}

function drawHeader(doc: PdfDoc, title: string, detail?: string): number {
  doc
    .font("Helvetica-Bold")
    .fontSize(20)
    .fillColor(INK)
    .text(APP_NAME, MARGIN, MARGIN);
  doc
    .font("Helvetica")
    .fontSize(9)
    .fillColor(MUTED)
    .text("Repostería", MARGIN, MARGIN + 26);

  doc
    .font("Helvetica-Bold")
    .fontSize(12)
    .fillColor(INK)
    .text(title, PAGE_WIDTH - MARGIN - 250, MARGIN, {
      width: 250,
      align: "right",
    });

  if (detail) {
    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor(MUTED)
      .text(detail, PAGE_WIDTH - MARGIN - 250, MARGIN + 20, {
        width: 250,
        align: "right",
      });
  }

  doc
    .moveTo(MARGIN, MARGIN + 52)
    .lineTo(PAGE_WIDTH - MARGIN, MARGIN + 52)
    .lineWidth(1)
    .strokeColor("#D1D5DB")
    .stroke();

  return MARGIN + 68;
}

function drawInvoiceHeader(doc: PdfDoc, numero: string): number {
  doc.rect(0, 0, PAGE_WIDTH, 118).fill(INK);
  doc.rect(0, 118, PAGE_WIDTH, 3).fill(ACCENT);

  doc.roundedRect(MARGIN, 30, 34, 34, 8).fill(ACCENT);
  doc
    .font("Helvetica-Bold")
    .fontSize(18)
    .fillColor("#FFFFFF")
    .text(APP_NAME, MARGIN + 44, 29);
  doc
    .font("Helvetica")
    .fontSize(8)
    .fillColor("#B9C0CC")
    .text(
      "Repostería · Inventario y punto de venta",
      MARGIN + 44,
      55,
      { width: 240 },
    );

  doc
    .font("Helvetica-Bold")
    .fontSize(20)
    .fillColor("#FFFFFF")
    .text("FACTURA", PAGE_WIDTH - MARGIN - 220, 29, {
      width: 220,
      align: "right",
    });
  doc
    .font("Helvetica-Bold")
    .fontSize(11)
    .fillColor("#E6C878")
    .text(`Nro. ${numero}`, PAGE_WIDTH - MARGIN - 220, 61, {
      width: 220,
      align: "right",
    });

  return 142;
}

function drawInvoiceMetaPanel(doc: PdfDoc, venta: VentaDTO, y: number): number {
  const panelHeight = 76;
  const columnWidth = (CONTENT_WIDTH - 32) / 2;

  doc
    .roundedRect(MARGIN, y, CONTENT_WIDTH, panelHeight, 8)
    .fillAndStroke("#F8FAFC", LINE);
  doc.rect(MARGIN, y, 4, panelHeight).fill(ACCENT);

  const fields: Array<[string, string]> = [
    ["Fecha", formatDateTime(venta.fecha)],
    ["Cajero", venta.cajero],
    ["Forma de pago", paymentLabel(venta.metodoPago)],
    ["Tasa aplicada", `${formatVES(venta.tasaCambioAplicada)} / USD`],
  ];

  fields.forEach(([label, value], index) => {
    const column = index % 2;
    const row = Math.floor(index / 2);
    const x = MARGIN + 16 + column * columnWidth;
    const fieldY = y + 14 + row * 32;

    doc
      .font("Helvetica-Bold")
      .fontSize(7)
      .fillColor(MUTED)
      .text(label.toUpperCase(), x, fieldY, { width: columnWidth - 12 });
    doc
      .font("Helvetica-Bold")
      .fontSize(9.5)
      .fillColor(INK)
      .text(value, x, fieldY + 12, {
        width: columnWidth - 12,
        height: 12,
        ellipsis: true,
      });
  });

  return y + panelHeight + 22;
}

function drawSectionTitle(doc: PdfDoc, title: string, y: number): number {
  doc
    .font("Helvetica-Bold")
    .fontSize(11)
    .fillColor(INK)
    .text(title, MARGIN, y);

  return y + 18;
}

function drawTableHeader(
  doc: PdfDoc,
  columns: TableColumn[],
  y: number,
  dark = false,
) {
  doc.rect(MARGIN, y, CONTENT_WIDTH, 22).fill(dark ? "#1F2937" : "#F3F4F6");

  doc
    .font("Helvetica-Bold")
    .fontSize(8)
    .fillColor(dark ? "#FFFFFF" : "#374151");
  for (const column of columns) {
    const align = column.align ?? "left";
    const x = align === "right" ? column.x + column.width - 6 : column.x + 6;
    doc.text(column.label, x, y + 7, {
      width: column.width - 12,
      align,
    });
  }

  doc
    .moveTo(MARGIN, y + 22)
    .lineTo(PAGE_WIDTH - MARGIN, y + 22)
    .lineWidth(0.75)
    .strokeColor(dark ? INK : "#9CA3AF")
    .stroke();
}

function drawKeyValue(
  doc: PdfDoc,
  label: string,
  value: string,
  x: number,
  y: number,
  width: number,
) {
  doc.font("Helvetica-Bold").fontSize(8).fillColor(MUTED).text(label, x, y);
  doc
    .font("Helvetica")
    .fontSize(9)
    .fillColor(INK)
    .text(value, x, y + 12, { width });
}

function drawStatBoxes(
  doc: PdfDoc,
  y: number,
  stats: Array<{ label: string; value: string }>,
) {
  const columns = 4;
  const gap = 8;
  const boxWidth = (CONTENT_WIDTH - gap * (columns - 1)) / columns;

  stats.slice(0, columns).forEach((stat, index) => {
    const x = MARGIN + index * (boxWidth + gap);
    doc
      .roundedRect(x, y, boxWidth, 52, 5)
      .fillAndStroke("#F9FAFB", LINE);
    doc
      .font("Helvetica")
      .fontSize(7.5)
      .fillColor(MUTED)
      .text(stat.label.toUpperCase(), x + 8, y + 8, {
        width: boxWidth - 16,
      });
    doc
      .font("Helvetica-Bold")
      .fontSize(11)
      .fillColor(INK)
      .text(stat.value, x + 8, y + 25, {
        width: boxWidth - 16,
      });
  });
}

function invoiceColumns(): TableColumn[] {
  return [
    { label: "Cant.", x: MARGIN, width: 54 },
    { label: "Descripción", x: MARGIN + 54, width: 190 },
    { label: "P. Unit. USD", x: MARGIN + 244, width: 88, align: "right" },
    { label: "Subtotal USD", x: MARGIN + 332, width: 90, align: "right" },
    { label: "Subtotal Bs", x: MARGIN + 422, width: CONTENT_WIDTH - 422, align: "right" },
  ];
}

export async function buildInvoicePdf(venta: VentaDTO): Promise<Buffer> {
  const numero = String(venta.numeroFactura).padStart(6, "0");
  const doc = createDocument(`Factura ${numero}`);
  const columns = invoiceColumns();
  const subtotalUSD = venta.detalles.reduce(
    (total, detalle) => total + detalle.subtotalUSD,
    0,
  );

  let y = drawInvoiceHeader(doc, numero);
  y = drawInvoiceMetaPanel(doc, venta, y);
  drawTableHeader(doc, columns, y, true);
  y += 22;

  venta.detalles.forEach((detalle, index) => {
    doc.font("Helvetica").fontSize(9);
    const descriptionLines = doc.heightOfString(detalle.nombreProducto, {
      width: columns[1].width - 12,
    });
    const rowHeight = Math.max(26, descriptionLines + 12);

    if (y + rowHeight > CONTENT_BOTTOM) {
      doc.addPage();
      y = drawInvoiceHeader(doc, numero);
      y = drawInvoiceMetaPanel(doc, venta, y);
      drawTableHeader(doc, columns, y, true);
      y += 22;
    }

    doc
      .rect(MARGIN, y, CONTENT_WIDTH, rowHeight)
      .fill(index % 2 === 0 ? "#FFFFFF" : "#F8FAFC");

    doc.font("Helvetica").fontSize(9).fillColor(INK);
    doc.text(
      formatQuantity(detalle.cantidad, detalle.unidadMedida),
      columns[0].x + 6,
      y + 7,
      { width: columns[0].width - 12 },
    );
    doc.text(detalle.nombreProducto, columns[1].x + 6, y + 6, {
      width: columns[1].width - 12,
    });
    doc.text(formatUSD(detalle.precioUnitarioUSD), columns[2].x + 6, y + 7, {
      width: columns[2].width - 12,
      align: "right",
    });
    doc.text(formatUSD(detalle.subtotalUSD), columns[3].x + 6, y + 7, {
      width: columns[3].width - 12,
      align: "right",
    });
    doc.text(
      formatVES(detalle.subtotalUSD * venta.tasaCambioAplicada),
      columns[4].x + 6,
      y + 7,
      { width: columns[4].width - 12, align: "right" },
    );

    doc
      .moveTo(MARGIN, y + rowHeight)
      .lineTo(PAGE_WIDTH - MARGIN, y + rowHeight)
      .lineWidth(0.5)
      .strokeColor(LINE)
      .stroke();

    y += rowHeight;
  });

  const boxHeight = 150;
  if (y + boxHeight + 58 > CONTENT_BOTTOM) {
    doc.addPage();
    y = drawInvoiceHeader(doc, numero);
    y = drawInvoiceMetaPanel(doc, venta, y);
    drawTableHeader(doc, columns, y, true);
    y += 22;
  }

  const boxY = y + 20;
  const boxX = PAGE_WIDTH - MARGIN - 272;
  const noteWidth = CONTENT_WIDTH - 292;

  doc
    .roundedRect(MARGIN, boxY, noteWidth, boxHeight, 8)
    .fillAndStroke(ACCENT_SOFT, LINE);
  doc
    .font("Helvetica-Bold")
    .fontSize(13)
    .fillColor(INK)
    .text("Gracias por su compra", MARGIN + 14, boxY + 20, {
      width: noteWidth - 28,
    });
  doc
    .font("Helvetica")
    .fontSize(9)
    .fillColor(MUTED)
    .text(
      "Conserve este documento para su control. Factura generada electrónicamente por inFlow.",
      MARGIN + 14,
      boxY + 48,
      { width: noteWidth - 28 },
    );
  doc
    .font("Helvetica-Bold")
    .fontSize(8)
    .fillColor(ACCENT)
    .text("PAGO REGISTRADO", MARGIN + 14, boxY + boxHeight - 34, {
      width: noteWidth - 28,
    });

  doc
    .roundedRect(boxX, boxY, 272, boxHeight, 8)
    .fillAndStroke("#FFFFFF", LINE);
  doc.rect(boxX + 8, boxY, 256, 4).fill(ACCENT);
  doc
    .font("Helvetica-Bold")
    .fontSize(10)
    .fillColor(INK)
    .text("Resumen de cobro", boxX + 14, boxY + 16, { width: 244 });

  const totals: Array<[string, string, boolean, boolean]> = [
    ["Subtotal USD", formatUSD(subtotalUSD), false, false],
    ["Total USD", formatUSD(venta.totalUSD), true, true],
    ["Total Bs", formatVES(venta.totalVES), true, false],
    ["IVA", "Exento / No aplica", false, false],
  ];

  totals.forEach(([label, value, strong, highlight], index) => {
    const rowY = boxY + 42 + index * 25;

    if (highlight) {
      doc.roundedRect(boxX + 10, rowY - 4, 252, 22, 4).fill(ACCENT_SOFT);
    }

    doc
      .font(strong ? "Helvetica-Bold" : "Helvetica")
      .fontSize(strong ? 10 : 9)
      .fillColor(strong ? INK : "#4B5563")
      .text(label, boxX + 16, rowY, { width: 110 });
    doc
      .font(strong ? "Helvetica-Bold" : "Helvetica")
      .fontSize(strong ? 11 : 9)
      .fillColor(strong ? INK : "#374151")
      .text(value, boxX + 132, rowY, { width: 126, align: "right" });
  });

  drawFooters(doc, `Factura ${numero}`);

  return toBuffer(doc);
}

function salesColumns(): TableColumn[] {
  return [
    { label: "Factura", x: MARGIN, width: 68 },
    { label: "Fecha", x: MARGIN + 68, width: 112 },
    { label: "Cajero", x: MARGIN + 180, width: 122 },
    { label: "Método", x: MARGIN + 302, width: 96 },
    { label: "USD", x: MARGIN + 398, width: 64, align: "right" },
    { label: "Bs", x: MARGIN + 462, width: CONTENT_WIDTH - 462, align: "right" },
  ];
}

function drawSalesTable(doc: PdfDoc, ventas: VentaDTO[], startY: number) {
  const columns = salesColumns();
  let y = startY;

  drawTableHeader(doc, columns, y);
  y += 22;

  for (const venta of ventas) {
    if (y + 22 > CONTENT_BOTTOM) {
      doc.addPage();
      y = drawHeader(doc, "DETALLE DE FACTURAS");
      drawTableHeader(doc, columns, y);
      y += 22;
    }

    doc.font("Helvetica").fontSize(8).fillColor(INK);
    doc.text(`#${String(venta.numeroFactura).padStart(6, "0")}`, columns[0].x + 6, y + 6, {
      width: columns[0].width - 12,
    });
    doc.text(formatDateTime(venta.fecha), columns[1].x + 6, y + 6, {
      width: columns[1].width - 12,
    });
    doc.text(venta.cajero, columns[2].x + 6, y + 6, {
      width: columns[2].width - 12,
      ellipsis: true,
    });
    doc.text(paymentLabel(venta.metodoPago), columns[3].x + 6, y + 6, {
      width: columns[3].width - 12,
    });
    doc.text(formatUSD(venta.totalUSD), columns[4].x + 6, y + 6, {
      width: columns[4].width - 12,
      align: "right",
    });
    doc.text(formatVES(venta.totalVES), columns[5].x + 6, y + 6, {
      width: columns[5].width - 12,
      align: "right",
    });

    doc
      .moveTo(MARGIN, y + 22)
      .lineTo(PAGE_WIDTH - MARGIN, y + 22)
      .lineWidth(0.5)
      .strokeColor(LINE)
      .stroke();

    y += 22;
  }

  return y;
}

export async function buildReportPdf(
  reporte: ReporteDTO,
  title = "Reporte de ventas",
): Promise<Buffer> {
  const doc = createDocument(title);
  let y = drawHeader(doc, title.toUpperCase(), `${reporte.desde} al ${reporte.hasta}`);

  drawStatBoxes(doc, y, [
    { label: "Ventas", value: String(reporte.cantidadVentas) },
    { label: "Total USD", value: formatUSD(reporte.totalUSD) },
    { label: "Total Bs", value: formatVES(reporte.totalVES) },
    {
      label: "Ticket promedio",
      value: formatUSD(
        reporte.cantidadVentas > 0
          ? reporte.totalUSD / reporte.cantidadVentas
          : 0,
      ),
    },
  ]);
  y += 70;

  y = drawSectionTitle(doc, "Desglose por método de pago", y);
  drawTableHeader(
    doc,
    [
      { label: "Método", x: MARGIN, width: 220 },
      { label: "Ventas", x: MARGIN + 220, width: 90, align: "right" },
      { label: "Total USD", x: MARGIN + 310, width: 110, align: "right" },
      { label: "Total Bs", x: MARGIN + 420, width: CONTENT_WIDTH - 420, align: "right" },
    ],
    y,
  );
  y += 22;

  for (const pago of reporte.pagos) {
    doc.font("Helvetica").fontSize(9).fillColor(INK);
    doc.text(paymentLabel(pago.metodoPago), MARGIN + 6, y + 6, {
      width: 208,
    });
    doc.text(String(pago.cantidadVentas), MARGIN + 220, y + 6, {
      width: 78,
      align: "right",
    });
    doc.text(formatUSD(pago.totalUSD), MARGIN + 310, y + 6, {
      width: 98,
      align: "right",
    });
    doc.text(formatVES(pago.totalVES), MARGIN + 420, y + 6, {
      width: CONTENT_WIDTH - 432,
      align: "right",
    });
    y += 22;
  }

  if (y + 60 > CONTENT_BOTTOM) {
    doc.addPage();
    y = drawHeader(doc, "DETALLE DE FACTURAS");
  }

  y = drawSectionTitle(doc, "Detalle de facturas", y + 16);
  drawSalesTable(doc, reporte.ventas, y);

  drawFooters(doc, title);

  return toBuffer(doc);
}

export async function buildDashboardPdf(data: DashboardData): Promise<Buffer> {
  const title = "Panel general";
  const doc = createDocument(title);
  const y = drawHeader(doc, "PANEL GENERAL", "Resumen del día");

  drawStatBoxes(doc, y, [
    { label: "Ventas hoy", value: String(data.ventasHoy.cantidad) },
    { label: "Total USD", value: formatUSD(data.ventasHoy.totalUSD) },
    { label: "Total Bs", value: formatVES(data.ventasHoy.totalVES) },
    {
      label: "Ticket promedio",
      value: formatUSD(data.ticketPromedioUSD),
    },
  ]);

  let cursor = y + 72;
  cursor = drawSectionTitle(
    doc,
    `Productos activos: ${data.productosActivos} · Usuarios activos: ${data.usuariosActivos}`,
    cursor,
  );
  drawKeyValue(
    doc,
    "Tasa vigente",
    `${formatVES(data.tasa)} / USD`,
    MARGIN,
    cursor,
    220,
  );
  cursor += 44;

  if (data.productosBajoStock.length > 0) {
    cursor = drawSectionTitle(doc, "Productos con bajo stock", cursor);
    drawTableHeader(
      doc,
      [
        { label: "Producto", x: MARGIN, width: 300 },
        { label: "Stock", x: MARGIN + 300, width: 100, align: "right" },
        { label: "Mínimo", x: MARGIN + 400, width: CONTENT_WIDTH - 400, align: "right" },
      ],
      cursor,
    );
    cursor += 22;

    for (const producto of data.productosBajoStock) {
      doc.font("Helvetica").fontSize(9).fillColor(INK);
      doc.text(producto.nombre, MARGIN + 6, cursor + 6, { width: 288 });
      doc.text(
        formatQuantity(producto.stock, producto.unidadMedida),
        MARGIN + 300,
        cursor + 6,
        { width: 88, align: "right" },
      );
      doc.text(
        formatQuantity(producto.stockMinimo, producto.unidadMedida),
        MARGIN + 400,
        cursor + 6,
        { width: CONTENT_WIDTH - 412, align: "right" },
      );
      cursor += 22;
    }
  }

  doc.addPage();
  drawSalesTable(doc, data.ultimasVentas, drawHeader(doc, "ÚLTIMAS VENTAS"));

  drawFooters(doc, title);

  return toBuffer(doc);
}
