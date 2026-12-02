import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ThermalTicket } from "@/components/ticket/thermal-ticket";
import { TicketToolbar } from "@/components/ticket/ticket-toolbar";
import { requireUser } from "@/lib/auth";
import { getVentaPorNumero } from "@/lib/data";

import "../../../ticket-print.css";

export const metadata: Metadata = {
  title: "Ticket térmico",
};

export const instant = false;

export default async function FacturaTicketPage({
  params,
  searchParams,
}: {
  params: Promise<{ numero: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  await requireUser();

  const { numero } = await params;
  const query = await searchParams;
  const numeroFactura = Number(numero);

  if (!Number.isInteger(numeroFactura) || numeroFactura <= 0) {
    notFound();
  }

  const venta = await getVentaPorNumero(numeroFactura);
  if (!venta) notFound();

  const width: 58 | 80 = query.ancho === "58" ? 58 : 80;
  const autoPrint = query.imprimir === "1";

  return (
    <main className="ticket-page min-h-dvh bg-[#0b0d11] px-4 py-6 print:bg-white print:p-0">
      <TicketToolbar
        numero={numeroFactura}
        autoPrint={autoPrint}
        width={width}
      />

      <div className={width === 58 ? "ticket-58" : undefined}>
        <ThermalTicket venta={venta} width={width} />
      </div>

      <p className="no-print mx-auto mt-4 max-w-3xl text-center text-[11px] leading-relaxed text-zinc-600">
        Vista previa del ticket · {width} mm · Al imprimir se ocultan los
        botones y se ajusta el papel térmico sin márgenes.
      </p>
    </main>
  );
}
