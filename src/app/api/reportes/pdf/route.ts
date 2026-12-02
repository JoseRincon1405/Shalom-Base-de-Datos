import type { NextRequest } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import { getReporte } from "@/lib/data";
import { buildReportPdf } from "@/lib/pdf";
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

  try {
    const reporte = await getReporte(parsed.data.desde, parsed.data.hasta);
    const pdf = await buildReportPdf(reporte);
    const nombre = `reporte-${reporte.desde}-a-${reporte.hasta}.pdf`;

    return new Response(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${nombre}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return Response.json(
      { error: "No se pudo generar el reporte PDF. Intenta nuevamente." },
      { status: 500 },
    );
  }
}
