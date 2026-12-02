import JSZip from "jszip";
import type { NextRequest } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import { getDashboardData, getReporte, getVentasReporte } from "@/lib/data";
import { buildDashboardPdf, buildInvoicePdf, buildReportPdf } from "@/lib/pdf";
import { reportRangeSchema } from "@/lib/validations";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return new Response("No autorizado", { status: 401 });
  }
  if (user.rol !== "ADMIN") {
    return new Response("No tienes permiso para descargar reportes", {
      status: 403,
    });
  }

  const parsed = reportRangeSchema.safeParse({
    desde: request.nextUrl.searchParams.get("desde"),
    hasta: request.nextUrl.searchParams.get("hasta"),
  });
  if (!parsed.success) {
    return new Response("Rango de fechas inválido", { status: 400 });
  }

  const { desde, hasta } = parsed.data;

  try {
    const [reporte, dashboard, ventas] = await Promise.all([
      getReporte(desde, hasta),
      getDashboardData(),
      getVentasReporte(desde, hasta),
    ]);

    const zip = new JSZip();
    zip.file(`reporte-${desde}-a-${hasta}.pdf`, await buildReportPdf(reporte));
    zip.file(
      `cierre-${reporte.desde}.pdf`,
      await buildReportPdf(reporte, "Cierre de caja"),
    );
    zip.file("panel-general.pdf", await buildDashboardPdf(dashboard));

    const facturas = zip.folder("facturas");
    if (facturas) {
      for (const venta of ventas) {
        const nombre = `factura-${String(venta.numeroFactura).padStart(6, "0")}.pdf`;
        facturas.file(nombre, await buildInvoicePdf(venta));
      }
    }

    const archivo = await zip.generateAsync({
      type: "nodebuffer",
      compression: "STORE",
    });

    return new Response(new Uint8Array(archivo), {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="inflow-documentos-${desde}-a-${hasta}.zip"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return Response.json(
      { error: "No se pudo generar el ZIP de documentos. Intenta nuevamente." },
      { status: 500 },
    );
  }
}
