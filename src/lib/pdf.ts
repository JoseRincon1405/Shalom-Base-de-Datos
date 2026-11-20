import PDFDocument from "pdfkit";

import type { DashboardData } from "@/lib/data";
import { APP_NAME, METODO_PAGO_LABELS } from "@/lib/constants";
import type { ReporteDTO, VentaDTO } from "@/lib/types";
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

type PdfDoc = PDFKit.PDFDocument;

type TableColumn = {
  label: string;
  x: number;
  width: number;
  align?: "left" | "right";
};

function createDocument(title: string): PdfDoc {
  const doc = new PDFDocument({
    size: "LETTER",
    margin: MARGIN,
    info: { Title: title, Author: APP_NAME },
  });

  doc.on("pageAdded", () => {
    doc
      .font("Helvetica")
      .fontSize(8)
      .fillColor("#6B7280")
      .text(
        `${APP_NAME} · ${title}`,
        MARGIN,
        PAGE_HEIGHT - 24,
        { width: CONTENT_WIDTH, align: "center" },
      );
  });

  return doc;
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

function drawHeader(doc: PdfDoc, title: string, detail?: string): number {
  doc
    .font("Helvetica-Bold")
    .fontSize(20)
    .fillColor("#111827")
    .text(APP_NAME, MARGIN, MARGIN);
  doc
    .font("Helvetica")
    .fontSize(9)
    .fillColor("#6B7280")
    .text("Repostería", MARGIN, MARGIN + 26);

  doc
    .font("Helvetica-Bold")
    .fontSize(12)
    .fillColor("#111827")
    .text(title, PAGE_WIDTH - MARGIN - 250, MARGIN, {
      width: 250,
      align: "right",
    });

  if (detail) {
    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor("#6B7280")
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

function drawSectionTitle(doc: PdfDoc, title: string, y: number): number {
  doc
    .font("Helvetica-Bold")
    .fontSize(11)
    .fillColor("#111827")
    .text(title, MARGIN, y);

  return y + 18;
}

function drawTableHeader(doc: PdfDoc, columns: TableColumn[], y: number) {
  doc.rect(MARGIN, y, CONTENT_WIDTH, 22).fill("#F3F4F6");

  doc.font("Helvetica-Bold").fontSize(8).fillColor("#374151");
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
    .strokeColor("#9CA3AF")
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
  doc.font("Helvetica-Bold").fontSize(8).fillColor("#6B7280").text(label, x, y);
  doc
    .font("Helvetica")
    .fontSize(9)
    .fillColor("#111827")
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
      .fillAndStroke("#F9FAFB", "#E5E7EB");
    doc
      .font("Helvetica")
      .fontSize(7.5)
      .fillColor("#6B7280")
      .text(stat.label.toUpperCase(), x + 8, y + 8, {
        width: boxWidth - 16,
      });
    doc
      .font("Helvetica-Bold")
      .fontSize(11)
      .fillColor("#111827")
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

function drawInvoiceMeta(doc: PdfDoc, venta: VentaDTO, y: number): number {
  drawKeyValue(
    doc,
    "Fecha",
    formatDateTime(venta.fecha),
    MARGIN,
    y,
    220,
  );
  drawKeyValue(doc, "Cajero", venta.cajero, MARGIN + 230, y, 250);
  drawKeyValue(
    doc,
    "Forma de pago",
    METODO_PAGO_LABELS[venta.metodoPago],
    MARGIN,
    y + 34,
    220,
  );
  drawKeyValue(
    doc,
    "Tasa aplicada",
    `${formatVES(venta.tasaCambioAplicada)} / USD`,
    MARGIN + 230,
    y + 34,
    250,
  );

  return y + 68;
}

export async function buildInvoicePdf(venta: VentaDTO): Promise<Buffer> {
  const numero = String(venta.numeroFactura).padStart(6, "0");
  const doc = createDocument(`Factura ${numero}`);
  const columns = invoiceColumns();

  let y = drawHeader(doc, "FACTURA", `Nro. ${numero}`);
  y = drawInvoiceMeta(doc, venta, y);
  drawTableHeader(doc, columns, y);
  y += 22;

  for (const detalle of venta.detalles) {
    doc.font("Helvetica").fontSize(9);
    const descriptionLines = doc.heightOfString(detalle.nombreProducto, {
      width: columns[1].width - 12,
    });
    const rowHeight = Math.max(24, descriptionLines + 10);

    if (y + rowHeight > PAGE_HEIGHT - MARGIN - 90) {
      doc.addPage();
      y = drawHeader(doc, "FACTURA", `Nro. ${numero}`);
      y = drawInvoiceMeta(doc, venta, y);
      drawTableHeader(doc, columns, y);
      y += 22;
    }

    doc.font("Helvetica").fontSize(9).fillColor("#111827");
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
      .strokeColor("#E5E7EB")
      .stroke();

    y += rowHeight;
  }

  const boxHeight = 132;
  if (y + boxHeight + 54 > PAGE_HEIGHT - MARGIN - 40) {
    doc.addPage();
    y = drawHeader(doc, "FACTURA", `Nro. ${numero}`);
  }

  const boxX = PAGE_WIDTH - MARGIN - 260;
  const boxY = y + 18;
  doc
    .roundedRect(boxX, boxY, 260, boxHeight, 6)
    .fillAndStroke("#F9FAFB", "#E5E7EB");

  const totals: Array<[string, string, boolean]> = [
    ["Subtotal USD", formatUSD(venta.totalUSD), false],
    ["Total USD", formatUSD(venta.totalUSD), true],
    ["Total Bs", formatVES(venta.totalVES), true],
    ["IVA", "Exento / No aplica", false],
  ];

  totals.forEach(([label, value, strong], index) => {
    const rowY = boxY + 14 + index * 28;
    doc
      .font(strong ? "Helvetica-Bold" : "Helvetica")
      .fontSize(strong ? 10 : 9)
      .fillColor(strong ? "#111827" : "#4B5563")
      .text(label, boxX + 14, rowY, { width: 110 });
    doc
      .font(strong ? "Helvetica-Bold" : "Helvetica")
      .fontSize(strong ? 11 : 9)
      .fillColor(strong ? "#111827" : "#374151")
      .text(value, boxX + 130, rowY, { width: 116, align: "right" });
  });

  const noteY = boxY + boxHeight + 22;
  doc
    .font("Helvetica-Bold")
    .fontSize(10)
    .fillColor("#111827")
    .text("Gracias por su compra", MARGIN, noteY, {
      width: CONTENT_WIDTH,
      align: "center",
    });
  doc
    .font("Helvetica")
    .fontSize(8)
    .fillColor("#6B7280")
    .text("Conserve este documento para su control.", MARGIN, noteY + 16, {
      width: CONTENT_WIDTH,
      align: "center",
    });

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
    if (y + 22 > PAGE_HEIGHT - MARGIN - 40) {
      doc.addPage();
      y = drawHeader(doc, "DETALLE DE FACTURAS");
      drawTableHeader(doc, columns, y);
      y += 22;
    }

    doc.font("Helvetica").fontSize(8).fillColor("#111827");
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
    doc.text(METODO_PAGO_LABELS[venta.metodoPago], columns[3].x + 6, y + 6, {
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
      .strokeColor("#E5E7EB")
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
    doc.font("Helvetica").fontSize(9).fillColor("#111827");
    doc.text(METODO_PAGO_LABELS[pago.metodoPago], MARGIN + 6, y + 6, {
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

  if (y + 60 > PAGE_HEIGHT - MARGIN - 40) {
    doc.addPage();
    y = drawHeader(doc, "DETALLE DE FACTURAS");
  }

  y = drawSectionTitle(doc, "Detalle de facturas", y + 16);
  drawSalesTable(doc, reporte.ventas, y);

  return toBuffer(doc);
}

export async function buildDashboardPdf(data: DashboardData): Promise<Buffer> {
  const doc = createDocument("Panel general");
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
      doc.font("Helvetica").fontSize(9).fillColor("#111827");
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

  return toBuffer(doc);
}
