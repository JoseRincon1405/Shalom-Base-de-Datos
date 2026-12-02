import type { TicketOverrides } from "@/lib/ticket";
import type { VentaDTO } from "@/lib/types";

const detalle = (
  id: string,
  nombreProducto: string,
  unidadMedida: VentaDTO["detalles"][number]["unidadMedida"],
  cantidad: number,
  precioUnitarioUSD: number,
  subtotalUSD: number,
): VentaDTO["detalles"][number] => ({
  id,
  nombreProducto,
  unidadMedida,
  cantidad,
  precioUnitarioUSD,
  subtotalUSD,
});

export const DEMO_VENTA: VentaDTO = {
  id: "demo-venta-shalom",
  numeroFactura: 94624,
  fecha: "2026-12-01T18:35:00.000Z",
  cajero: "María González",
  metodoPago: "PUNTO_VENTA",
  totalUSD: 28.55,
  totalVES: 8793.2,
  tasaCambioAplicada: 307.993,
  detalles: [
    detalle("demo-1", "Harina de trigo todo uso 1kg", "UNIDAD", 4, 1, 4),
    detalle("demo-2", "Azúcar refinada 1kg", "UNIDAD", 2, 1.1, 2.2),
    detalle("demo-3", "Mantequilla sin sal 250g", "UNIDAD", 1, 2.35, 2.35),
    detalle(
      "demo-4",
      "Huevos de gallina (paquete de 12)",
      "PAQUETE",
      3,
      2.8,
      8.4,
    ),
    detalle("demo-5", "Leche en polvo 900g", "UNIDAD", 1, 6.5, 6.5),
    detalle("demo-6", "Chocolate semiamargo 1kg", "UNIDAD", 1, 4.2, 4.2),
    detalle("demo-7", "Vainilla 120ml", "UNIDAD", 2, 0.45, 0.9),
  ],
};

export const DEMO_TICKET_OVERRIDES: TicketOverrides = {
  caja: "CAJA1",
  cajero: "María González",
  vendedor: "José Ramírez",
  ordenDespacho: "OD-00094624",
  pagos: [
    { etiqueta: "Tarjeta de Débito", monto: 5000 },
    { etiqueta: "Pago Móvil", monto: 3793.2 },
  ],
  cambio: 0,
};
