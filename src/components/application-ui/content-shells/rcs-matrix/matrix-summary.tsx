'use client';

import { StatRow, StatTile } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { centsToUsd } from '@/services/rcs-matrix.service';
import type { MatrixSummary as Summary } from './use-matrix-data';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Los números del período en una sola fila: cuánta gente, a quién llamar y cuánto dinero. */
export function MatrixSummary({ summary, loading }: { summary: Summary; loading: boolean }) {
  const { kpis } = summary;
  // Sin dato todavía se pinta "—": un cero parecería real.
  const show = (value: string | number) => (loading ? '—' : String(value));

  return (
    <StatRow>
      <StatTile
        label="Personas"
        value={show(summary.people)}
        hint={`${plural(kpis.lists, 'lista', 'listas')} y ${plural(kpis.orders, 'pedido', 'pedidos')} en el período`}
      />
      <StatTile
        label="Por llamar"
        value={show(summary.toCall)}
        tone={summary.toCall > 0 ? 'warning' : 'neutral'}
        hint={`Contestaron el WhatsApp · ${summary.goingThisWeek} van esta semana`}
      />
      <StatTile
        label="En carritos"
        value={show(centsToUsd(kpis.potentialCents))}
        hint={`${plural(summary.unpaid, 'persona', 'personas')} sin pagar`}
      />
      <StatTile
        label="Cobrado"
        value={show(centsToUsd(kpis.collectedCents))}
        hint={`Pedido promedio ${centsToUsd(kpis.avgTicketCents)} · ${centsToUsd(kpis.unpaidCents)} por cobrar`}
      />
    </StatRow>
  );
}
