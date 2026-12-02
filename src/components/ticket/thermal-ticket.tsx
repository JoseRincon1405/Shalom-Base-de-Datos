import {
  buildTicketData,
  formatTicketCount,
  formatTicketMoney,
  type TicketConfig,
  type TicketOverrides,
} from "@/lib/ticket";
import type { VentaDTO } from "@/lib/types";
import { cn } from "@/lib/utils";

import styles from "./thermal-ticket.module.css";

export type ThermalTicketProps = {
  venta: VentaDTO;
  overrides?: TicketOverrides;
  config?: Partial<TicketConfig>;
  width?: 58 | 80;
  className?: string;
};

export function ThermalTicket({
  venta,
  overrides,
  config,
  width = 80,
  className,
}: ThermalTicketProps) {
  const data = buildTicketData(venta, {
    ...overrides,
    config: {
      ...overrides?.config,
      ...config,
    },
  });

  const money = (value: number) => formatTicketMoney(value, data.config);

  const metaPartes = [
    data.caja ? `CAJA: ${data.caja}` : null,
    data.cajero ? `Cajera: ${data.cajero}` : null,
    data.vendedor ? `Vendedor: ${data.vendedor}` : null,
  ].filter(Boolean);

  return (
    <article
      className={cn(styles.ticket, width === 58 && styles.narrow, className)}
      aria-label={`Ticket de factura ${data.numero}`}
    >
      <header className={styles.header}>
        <p className={styles.company}>{data.empresa.nombre}</p>
        <p>RIF: {data.empresa.rif}</p>
        <p>{data.empresa.direccion}</p>
        <p>{data.empresa.ciudad}</p>
      </header>

      <div className={styles.gap} />

      <section className={styles.meta}>
        <div className={styles.row}>
          <span>FACTURA:</span>
          <span>{data.numero}</span>
        </div>
        <div className={styles.row}>
          <span>FECHA: {data.fecha}</span>
          <span>HORA: {data.hora}</span>
        </div>
        <div className={styles.row}>
          <span>Orden de Despacho</span>
          <span>{data.ordenDespacho ?? data.caja ?? ""}</span>
        </div>
        {metaPartes.length > 0 ? (
          <p className={styles.metaNote}>{metaPartes.join(" / ")}</p>
        ) : null}
      </section>

      <hr className={styles.rule} />

      <section className={styles.items}>
        {data.lineas.map((linea) => (
          <div key={linea.id} className={styles.item}>
            <p className={styles.itemDescription}>
              {linea.cantidadTexto} x {linea.descripcion}
            </p>
            <p className={styles.itemAmount}>{money(linea.monto)}</p>
          </div>
        ))}
      </section>

      <hr className={styles.rule} />

      <section className={styles.totals}>
        <div className={styles.row}>
          <span>SUB-TOTAL</span>
          <span>{money(data.subtotal)}</span>
        </div>
        <div className={styles.row}>
          <span>
            {data.config.aplicaIva
              ? `I.V.A (${data.config.ivaAlicuota}%)`
              : "I.V.A"}
          </span>
          <span>{data.config.aplicaIva ? money(data.iva) : "EXENTO"}</span>
        </div>
        <div className={cn(styles.row, styles.totalRow)}>
          <span>TOTAL</span>
          <span>{money(data.total)}</span>
        </div>
      </section>

      <hr className={styles.rule} />

      <section className={styles.payments}>
        <p className={styles.sectionTitle}>FORMAS DE PAGO:</p>
        {data.pagos.map((pago, index) => (
          <div
            key={`${pago.etiqueta}-${index}`}
            className={styles.row}
          >
            <span>{pago.etiqueta}</span>
            <span>{money(pago.monto)}</span>
          </div>
        ))}
        <div className={styles.row}>
          <span>CAMBIO</span>
          <span>{money(data.cambio)}</span>
        </div>
      </section>

      <div className={styles.footer}>
        <p>Cantidad: {formatTicketCount(data.cantidadTotal)}</p>
      </div>
    </article>
  );
}
