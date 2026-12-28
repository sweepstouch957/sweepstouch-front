'use client';

import {
  StatRow,
  StatTile,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { num } from '@/components/application-ui/content-shells/store-managment/panel/sweepstakes/constants';
import { percent } from '@/components/application-ui/content-shells/sweepstake-stats/constants';
import type { TodayNumbersState } from './use-sweepstakes-dashboard';

/** Los cuatro números de hoy. No dependen de los filtros. */
export function TodayNumbers({ daily, summary }: Pick<TodayNumbersState, 'daily' | 'summary'>) {
  const yesterday = daily?.comparisons?.vsYesterday;
  const delta = yesterday?.deltaPercent ?? 0;
  const toCheck = (summary?.offline ?? 0) + (summary?.noDataToday ?? 0);

  return (
    <StatRow min={150}>
      <StatTile
        label="Registros de hoy"
        value={daily ? num(daily.today?.total) : '—'}
        hint={
          daily
            ? `${num(daily.today?.newUsers)} nuevos · ${num(daily.today?.existingUsers)} ya eran clientes`
            : 'En todos los sorteos'
        }
      />
      <StatTile
        label="Contra ayer"
        value={daily ? `${delta > 0 ? '+' : ''}${delta.toFixed(1)}%` : '—'}
        hint={yesterday ? `Ayer: ${num(yesterday.total)} registros` : 'Registros de ayer'}
      />
      <StatTile
        label="Tiendas al día"
        value={summary ? num(summary.online) : '—'}
        hint={
          summary
            ? `De ${num(summary.totalActive)} activas · ${percent(summary.online, summary.totalActive)}%`
            : 'De las tiendas activas'
        }
      />
      <StatTile
        label="Sin registros"
        value={summary ? num(toCheck) : '—'}
        hint={
          summary
            ? `${num(summary.offline)} hace más de un día · ${num(summary.noDataToday)} sólo hoy`
            : 'Hoy o desde hace días'
        }
        tone={toCheck > 0 ? 'warning' : 'neutral'}
      />
    </StatRow>
  );
}
