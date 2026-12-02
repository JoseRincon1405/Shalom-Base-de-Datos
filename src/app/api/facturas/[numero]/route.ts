import { getCurrentUser } from "@/lib/auth";
import { getVentaPorNumero } from "@/lib/data";
import { buildInvoicePdf } from "@/lib/pdf";
import { buildThermalTicketPdf } from "@/lib/ticket-pdf";

export async function GET(
  request: Request,
  context: RouteContext<"/api/facturas/[numero]">,
) {
  const user = await getCurrentUser();
  if (!user) {
    return Response.json({ error: "No autorizado" }, { status: 401 });
  }

  const { numero } = await context.params;
  const numeroFactura = Number(numero);
  if (!Number.isInteger(numeroFactura) || numeroFactura <= 0) {
    return Response.json(
      { error: "Número de factura inválido" },
      { status: 400 },
    );
  }

  const formato = new URL(request.url).searchParams.get("formato") ?? "ticket";
  const esCarta = formato === "carta";

  try {
    const venta = await getVentaPorNumero(numeroFactura);
    if (!venta) {
      return Response.json(
        { error: "Factura no encontrada" },
        { status: 404 },
      );
    }

    const pdf = esCarta
      ? await buildInvoicePdf(venta)
      : await buildThermalTicketPdf(venta);
    const prefijo = esCarta ? "factura" : "ticket";
    const nombre = `${prefijo}-${String(numeroFactura).padStart(8, "0")}.pdf`;

    return new Response(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${nombre}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return Response.json(
      { error: "No se pudo generar la factura. Intenta nuevamente." },
      { status: 500 },
    );
  }
}
