"use client";

import { ArrowLeft, Download, FileText, Printer } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";

const LINK_CLASS =
  "inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-line bg-ink-950 px-3 text-xs font-medium text-zinc-200 transition-colors hover:border-gold/50 hover:text-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/50";

export function TicketToolbar({
  numero,
  autoPrint = false,
  width = 80,
}: {
  numero?: number;
  autoPrint?: boolean;
  width?: 58 | 80;
}) {
  useEffect(() => {
    if (!autoPrint) return;

    const timer = window.setTimeout(() => window.print(), 500);
    return () => window.clearTimeout(timer);
  }, [autoPrint]);

  const base = numero ? `/facturas/${numero}/ticket` : "/ticket-demo";
  const otroAncho: 58 | 80 = width === 80 ? 58 : 80;

  return (
    <div className="no-print mx-auto mb-4 flex w-full max-w-3xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-ink-900/95 px-4 py-3">
      <Link
        href="/pos"
        className="inline-flex items-center gap-2 text-xs font-medium text-zinc-300 transition-colors hover:text-gold"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Volver al POS
      </Link>

      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full border border-line bg-ink-950 px-2.5 py-1 text-[11px] text-zinc-500">
          Vista {width} mm
        </span>
        <Link href={`${base}?ancho=${otroAncho}`} className={LINK_CLASS}>
          <FileText className="h-3.5 w-3.5" />
          Cambiar a {otroAncho} mm
        </Link>
        {numero ? (
          <>
            <a
              href={`/api/facturas/${numero}?formato=ticket`}
              download
              className={LINK_CLASS}
            >
              <Download className="h-3.5 w-3.5" />
              Ticket PDF
            </a>
            <a
              href={`/api/facturas/${numero}?formato=carta`}
              download
              className={LINK_CLASS}
            >
              <FileText className="h-3.5 w-3.5" />
              Factura carta
            </a>
          </>
        ) : null}
        <Button
          size="sm"
          onClick={() => window.print()}
          icon={<Printer className="h-3.5 w-3.5" />}
        >
          Imprimir
        </Button>
      </div>
    </div>
  );
}
