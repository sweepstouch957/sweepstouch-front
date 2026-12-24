'use client';

import { StatRow, StatTile } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { CampaignRequestStats } from '@/services/campaign-request.service';
import { PIPELINE, pipelineCount } from './constants';

/** Cuántas solicitudes hay en cada tramo del camino, en una sola fila. */
export default function RequestStats({ stats }: { stats?: CampaignRequestStats }) {
  // Sin dato todavía se pinta "—": un cero parecería real y la fila no salta al llegar.
  const shown = (count: number) => (stats ? count.toLocaleString('es-US') : '—');

  return (
    <StatRow min={130}>
      <StatTile
        label="Todas"
        value={shown(stats?.total ?? 0)}
      />
      {PIPELINE.map((group) => (
        <StatTile
          key={group.label}
          label={group.label}
          value={shown(stats ? pipelineCount(stats, group.statuses) : 0)}
        />
      ))}
    </StatRow>
  );
}
