'use client';

import { StatRow, StatTile } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { ContractStatsResponse } from '@/services/store.service';
import { CONTRACT_STATUSES } from './constants';

/** Cuántos contratos hay en total y en cada estado, en una sola fila. */
export default function ContractStats({ stats }: { stats?: ContractStatsResponse }) {
  // Sin dato todavía se pinta "—": un cero parecería real y la fila no salta al llegar.
  const count = (key: keyof ContractStatsResponse) =>
    stats ? (stats[key] ?? 0).toLocaleString('es-US') : '—';

  return (
    <StatRow min={130}>
      <StatTile
        label="Todos"
        value={count('total')}
      />
      {CONTRACT_STATUSES.map((status) => (
        <StatTile
          key={status.value}
          label={status.plural}
          value={count(status.statsKey)}
        />
      ))}
    </StatRow>
  );
}
