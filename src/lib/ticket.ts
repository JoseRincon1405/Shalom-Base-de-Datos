import type { MetodoPago, UnidadMedida, VentaDTO } from "@/lib/types";
import { round2, round3 } from "@/lib/utils";

export const EMPRESA_SHALOM = {
  nombre: "INVERSIONES SHALOM, F.P.",
  rif: "V-183715308",
  direccion: "AV. INDEPENDENCIA, CASCO CENTRAL",
  ciudad: "CABIMAS, EDO. ZULIA",
} as const;

export const TICKET_ANCHO_MM = 80;
export const TICKET_ANCHO_ESTRECHO_MM = 58;
export const TICKET_IVA_ALICUOTA = 16;
export const TICKET_MONEDA_PREFIJO = "Bs.";
const TICKET_TIME_ZONE = "America/Caracas";

export type TicketConfig = {
  /** Prefijo de moneda, por ejemplo "Bs." o "Bss". */
  monedaPrefijo: string;
  /** Si la venta causa IVA. Por defecto los productos son exentos. */
  aplicaIva: boolean;
  /** Alícuota de IVA en porcentaje (16 = 16%), solo si aplicaIva es true. */
  ivaAlicuota: number;
  /** Si los precios de la venta ya incluyen IVA. */
  preciosIncluyenIva: boolean;
};

export const DEFAULT_TICKET_CONFIG: TicketConfig = {
  monedaPrefijo: TICKET_MONEDA_PREFIJO,
  aplicaIva: false,
  ivaAlicuota: TICKET_IVA_ALICUOTA,
  preciosIncluyenIva: true,
};

export const TICKET_METODO_PAGO_LABELS: Record<MetodoPago, string> = {
  EFECTIVO_USD: "Divisas",
  PAGO_MOVIL: "Pago Móvil",
  ZELLE: "Zelle",
  EFECTIVO_VES: "Efectivo Bs.",
  MIXTO: "Pago Mixto",
  PUNTO_VENTA: "Tarjeta de Débito",
};

export type TicketLinea = {
  id: string;
  cantidad: number;
  cantidadTexto: string;
  descripcion: string;
  monto: number;
};

export type TicketPago = {
  etiqueta: string;
  monto: number;
};

export type TicketOverrides = {
  caja?: string | null;
  cajero?: string | null;
  vendedor?: string | null;
  ordenDespacho?: string | null;
  pagos?: TicketPago[];
  cambio?: number;
  config?: Partial<TicketConfig>;
};

export type TicketData = {
  empresa: typeof EMPRESA_SHALOM;
  numero: string;
  fecha: string;
  hora: string;
  ordenDespacho: string | null;
  caja: string | null;
  cajero: string | null;
  vendedor: string | null;
  lineas: TicketLinea[];
  cantidadTotal: number;
  subtotal: number;
  iva: number;
  total: number;
  pagos: TicketPago[];
  cambio: number;
  metodoPago: MetodoPago;
  tasaCambio: number;
  config: TicketConfig;
};

const UNIDAD_TICKET: Record<UnidadMedida, string> = {
  KG: "kg",
  GRAMO: "g",
  ML: "ml",
  LITRO: "L",
  UNIDAD: "",
  PAQUETE: "paq",
};

export function formatTicketNumero(numeroFactura: number): string {
  return String(numeroFactura).padStart(8, "0");
}

export function formatTicketMoney(
  value: number,
  config: TicketConfig = DEFAULT_TICKET_CONFIG,
): string {
  const formatted = new Intl.NumberFormat("es-VE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
    .format(round2(value))
    .replace(/\u00a0/g, " ");

  return `${config.monedaPrefijo} ${formatted}`;
}

export function formatTicketQuantity(
  value: number,
  unidad: UnidadMedida,
): string {
  const decimals =
    unidad === "UNIDAD" || unidad === "PAQUETE"
      ? 0
      : value % 1 === 0
        ? 0
        : 3;

  const formatted = new Intl.NumberFormat("es-VE", {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  }).format(value);

  const sufijo = UNIDAD_TICKET[unidad];
  return sufijo ? `${formatted} ${sufijo}` : formatted;
}

export function formatTicketCount(value: number): string {
  return new Intl.NumberFormat("es-VE", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
  }).format(round3(value));
}

type DateTimePart = "day" | "month" | "year" | "hour" | "minute" | "dayPeriod";

function partValue(
  parts: Intl.DateTimeFormatPart[],
  type: DateTimePart,
): string {
  return parts.find((part) => part.type === type)?.value ?? "";
}

export function formatTicketDate(value: Date | string): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TICKET_TIME_ZONE,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).formatToParts(new Date(value));

  return `${partValue(parts, "day")}/${partValue(parts, "month")}/${partValue(parts, "year")}`;
}

export function formatTicketTime(value: Date | string): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TICKET_TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).formatToParts(new Date(value));

  const periodo = partValue(parts, "dayPeriod").toLowerCase();
  return `${partValue(parts, "hour")}:${partValue(parts, "minute")} ${periodo}`;
}

export function calcularDesgloseIva(
  total: number,
  config: TicketConfig = DEFAULT_TICKET_CONFIG,
): { subtotal: number; iva: number; total: number } {
  const totalRedondeado = round2(total);

  if (!config.aplicaIva) {
    return { subtotal: totalRedondeado, iva: 0, total: totalRedondeado };
  }

  const factor = 1 + config.ivaAlicuota / 100;

  if (config.preciosIncluyenIva) {
    const subtotal = round2(totalRedondeado / factor);
    return {
      subtotal,
      iva: round2(totalRedondeado - subtotal),
      total: totalRedondeado,
    };
  }

  const subtotal = totalRedondeado;
  const iva = round2(subtotal * (config.ivaAlicuota / 100));
  return { subtotal, iva, total: round2(subtotal + iva) };
}

export function buildTicketData(
  venta: VentaDTO,
  overrides: TicketOverrides = {},
): TicketData {
  const config: TicketConfig = {
    ...DEFAULT_TICKET_CONFIG,
    ...overrides.config,
  };

  const { subtotal, iva, total } = calcularDesgloseIva(venta.totalVES, config);

  const lineas: TicketLinea[] = venta.detalles.map((detalle) => ({
    id: detalle.id,
    cantidad: detalle.cantidad,
    cantidadTexto: formatTicketQuantity(
      detalle.cantidad,
      detalle.unidadMedida,
    ),
    descripcion: detalle.nombreProducto.toLocaleUpperCase("es-VE"),
    monto: round2(detalle.subtotalUSD * venta.tasaCambioAplicada),
  }));

  const cantidadTotal = round3(
    venta.detalles.reduce((suma, detalle) => suma + detalle.cantidad, 0),
  );

  const pagos: TicketPago[] =
    overrides.pagos && overrides.pagos.length > 0
      ? overrides.pagos.map((pago) => ({
          etiqueta: pago.etiqueta,
          monto: round2(pago.monto),
        }))
      : [
          {
            etiqueta: TICKET_METODO_PAGO_LABELS[venta.metodoPago],
            monto: total,
          },
        ];

  return {
    empresa: EMPRESA_SHALOM,
    numero: formatTicketNumero(venta.numeroFactura),
    fecha: formatTicketDate(venta.fecha),
    hora: formatTicketTime(venta.fecha),
    ordenDespacho: overrides.ordenDespacho ?? null,
    caja: overrides.caja ?? null,
    cajero: overrides.cajero ?? venta.cajero,
    vendedor: overrides.vendedor ?? null,
    lineas,
    cantidadTotal,
    subtotal,
    iva,
    total,
    pagos,
    cambio: round2(overrides.cambio ?? 0),
    metodoPago: venta.metodoPago,
    tasaCambio: venta.tasaCambioAplicada,
    config,
  };
}
