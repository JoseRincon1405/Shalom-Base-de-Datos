import type { Metadata } from "next";

import { ThermalTicket } from "@/components/ticket/thermal-ticket";
import { TicketToolbar } from "@/components/ticket/ticket-toolbar";
import { DEMO_TICKET_OVERRIDES, DEMO_VENTA } from "@/lib/ticket-demo";

import "../ticket-print.css";

export const metadata: Metadata = {
  title: "Vista previa de ticket",
};

export const instant = false;

export default async function TicketDemoPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const query = await searchParams;
  const width: 58 | 80 = query.ancho === "58" ? 58 : 80;

  return (
    <main className="ticket-page min-h-dvh bg-[#0b0d11] px-4 py-6 print:bg-white print:p-0">
      <TicketToolbar width={width} />

      <div className={width === 58 ? "ticket-58" : undefined}>
        <ThermalTicket
          venta={DEMO_VENTA}
          overrides={DEMO_TICKET_OVERRIDES}
          width={width}
        />
      </div>

      <p className="no-print mx-auto mt-4 max-w-3xl text-center text-[11px] leading-relaxed text-zinc-600">
        Datos de ejemplo: INVERSIONES SHALOM, F.P. · Factura 00094624 · 14
        unidades · Base imponible + IVA 16% desglosados desde un total que ya
        incluye IVA.
      </p>
    </main>
  );
}
