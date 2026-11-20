import { getCurrentUser } from "@/lib/auth";
import { getVentaPorNumero } from "@/lib/data";
import { buildInvoicePdf } from "@/lib/pdf";

export async function GET(
  _request: Request,
  context: RouteContext<"/api/facturas/[numero]">,
) {
  const user = await getCurrentUser();
  if (!user) {
    return new Response("No autorizado", { status: 401 });
  }

  const { numero } = await context.params;
  const numeroFactura = Number(numero);
  if (!Number.isInteger(numeroFactura) || numeroFactura <= 0) {
    return new Response("Número de factura inválido", { status: 400 });
  }

  const venta = await getVentaPorNumero(numeroFactura);
  if (!venta) {
    return new Response("Factura no encontrada", { status: 404 });
  }

  const pdf = await buildInvoicePdf(venta);
  const nombre = `factura-${String(numeroFactura).padStart(6, "0")}.pdf`;

  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${nombre}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
