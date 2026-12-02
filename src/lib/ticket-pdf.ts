import PDFDocument from "pdfkit";

import {
  buildTicketData,
  formatTicketCount,
  formatTicketMoney,
  type TicketOverrides,
} from "@/lib/ticket";
import type { VentaDTO } from "@/lib/types";

const MM_TO_PT = 72 / 25.4;
const PAGE_WIDTH = 80 * MM_TO_PT;
const MARGIN = 6;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;
const BASE_SIZE = 7.5;
const FONT = "Courier";
const FONT_BOLD = "Courier-Bold";

type Align = "left" | "center" | "right";

type Block =
  | { type: "text"; text: string; align: Align; bold: boolean; size: number }
  | { type: "row"; left: string; right: string; bold: boolean; size: number }
  | { type: "rule" }
  | { type: "space"; height: number };

function lineHeight(size: number): number {
  return size * 1.3;
}

function blockHeight(block: Block): number {
  if (block.type === "rule") return 7;
  if (block.type === "space") return block.height;
  return lineHeight(block.size);
}

function charsFor(size: number): number {
  return Math.max(8, Math.floor(CONTENT_WIDTH / (size * 0.6)));
}

function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [""];

  const lines: string[] = [];
  let line = "";

  for (const raw of words) {
    let word = raw;

    while (word.length > maxChars) {
      if (line) {
        lines.push(line);
        line = "";
      }
      lines.push(word.slice(0, maxChars));
      word = word.slice(maxChars);
    }

    if (!line) {
      line = word;
      continue;
    }

    if (line.length + 1 + word.length <= maxChars) {
      line += ` ${word}`;
    } else {
      lines.push(line);
      line = word;
    }
  }

  if (line) lines.push(line);
  return lines.length > 0 ? lines : [""];
}

function pushText(
  blocks: Block[],
  text: string,
  options: { align?: Align; bold?: boolean; size?: number } = {},
) {
  const size = options.size ?? BASE_SIZE;
  const align = options.align ?? "left";
  const bold = options.bold ?? false;

  for (const line of wrapText(text, charsFor(size))) {
    blocks.push({ type: "text", text: line, align, bold, size });
  }
}

function pushRow(
  blocks: Block[],
  left: string,
  right: string,
  options: { bold?: boolean; size?: number } = {},
) {
  const size = options.size ?? BASE_SIZE;
  const bold = options.bold ?? false;
  const rightChars = right.length;
  const leftChars = Math.max(10, charsFor(size) - rightChars - 1);

  wrapText(left, leftChars).forEach((text, index) => {
    blocks.push({
      type: "row",
      left: text,
      right: index === 0 ? right : "",
      bold,
      size,
    });
  });
}

function buildBlocks(venta: VentaDTO, overrides?: TicketOverrides) {
  const data = buildTicketData(venta, overrides);
  const money = (value: number) => formatTicketMoney(value, data.config);
  const blocks: Block[] = [];

  pushText(blocks, data.empresa.nombre, {
    align: "center",
    bold: true,
    size: 8.5,
  });
  pushText(blocks, `RIF: ${data.empresa.rif}`, { align: "center" });
  pushText(blocks, data.empresa.direccion, { align: "center" });
  pushText(blocks, data.empresa.ciudad, { align: "center" });

  blocks.push({ type: "space", height: 8 });

  pushRow(blocks, "FACTURA:", data.numero);
  pushRow(blocks, `FECHA: ${data.fecha}`, `HORA: ${data.hora}`);
  pushRow(
    blocks,
    "Orden de Despacho",
    data.ordenDespacho ?? data.caja ?? "",
  );

  const meta = [
    data.caja ? `CAJA: ${data.caja}` : null,
    data.cajero ? `Cajera: ${data.cajero}` : null,
    data.vendedor ? `Vendedor: ${data.vendedor}` : null,
  ]
    .filter(Boolean)
    .join(" / ");

  if (meta) pushText(blocks, meta);

  blocks.push({ type: "rule" });

  for (const linea of data.lineas) {
    pushRow(
      blocks,
      `${linea.cantidadTexto} x ${linea.descripcion}`,
      money(linea.monto),
    );
  }

  blocks.push({ type: "rule" });

  pushRow(blocks, "SUB-TOTAL", money(data.subtotal));
  pushRow(
    blocks,
    data.config.aplicaIva
      ? `I.V.A (${data.config.ivaAlicuota}%)`
      : "I.V.A",
    data.config.aplicaIva ? money(data.iva) : "EXENTO",
  );
  pushRow(blocks, "TOTAL", money(data.total), { bold: true, size: 8.5 });

  blocks.push({ type: "rule" });

  pushText(blocks, "FORMAS DE PAGO:", { bold: true });
  for (const pago of data.pagos) {
    pushRow(blocks, pago.etiqueta, money(pago.monto));
  }
  pushRow(blocks, "CAMBIO", money(data.cambio));

  blocks.push({ type: "space", height: 10 });
  pushText(blocks, `Cantidad: ${formatTicketCount(data.cantidadTotal)}`, {
    align: "center",
  });

  return { data, blocks };
}

function toBuffer(doc: PDFKit.PDFDocument): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];

    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    doc.end();
  });
}

export async function buildThermalTicketPdf(
  venta: VentaDTO,
  overrides?: TicketOverrides,
): Promise<Buffer> {
  const { data, blocks } = buildBlocks(venta, overrides);
  const altura =
    MARGIN * 2 +
    blocks.reduce((total, block) => total + blockHeight(block), 0) +
    6;

  const doc = new PDFDocument({
    size: [PAGE_WIDTH, altura],
    margin: 0,
    info: {
      Title: `Ticket ${data.numero}`,
      Author: data.empresa.nombre,
      Subject: "Ticket térmico 80mm",
    },
  });

  let y = MARGIN;

  for (const block of blocks) {
    if (block.type === "space") {
      y += block.height;
      continue;
    }

    if (block.type === "rule") {
      doc
        .moveTo(MARGIN, y + 3)
        .lineTo(PAGE_WIDTH - MARGIN, y + 3)
        .lineWidth(0.5)
        .strokeColor("#000000")
        .stroke();
      y += blockHeight(block);
      continue;
    }

    doc
      .font(block.bold ? FONT_BOLD : FONT)
      .fontSize(block.size)
      .fillColor("#000000");

    if (block.type === "text") {
      doc.text(block.text, MARGIN, y, {
        width: CONTENT_WIDTH,
        align: block.align,
        lineBreak: false,
      });
    } else {
      doc.text(block.left, MARGIN, y, {
        width: CONTENT_WIDTH,
        align: "left",
        lineBreak: false,
      });

      if (block.right) {
        doc.text(block.right, MARGIN, y, {
          width: CONTENT_WIDTH,
          align: "right",
          lineBreak: false,
        });
      }
    }

    y += blockHeight(block);
  }

  return toBuffer(doc);
}
