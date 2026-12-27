'use client';

import {
  StatRow,
  StatTile,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { num } from '@/components/application-ui/content-shells/store-managment/panel/sweepstakes/constants';
import { percent } from './constants';
import type { SweepstakeStatsState } from './use-sweepstake-stats';

/** Los cinco números del sorteo, con los filtros puestos. */
export function StatsNumbers({ totals, ready }: Pick<SweepstakeStatsState, 'totals' | 'ready'>) {
  // Sin datos, una raya: un cero parecería un resultado.
  const shown = (value: number) => (ready ? num(value) : '—');
  const share = (value: number) =>
    totals.registrations > 0
      ? `${percent(value, totals.registrations)}% de los participantes`
      : 'De los participantes';
  const perStore = totals.stores > 0 ? totals.tickets / totals.stores : 0;

  return (
    <StatRow>
      <StatTile
        label="Participantes"
        value={shown(totals.registrations)}
        hint="Personas registradas"
      />
      <StatTile
        label="Clientes nuevos"
        value={shown(totals.newNumbers)}
        hint={share(totals.newNumbers)}
      />
      <StatTile
        label="Ya eran clientes"
        value={shown(totals.existing)}
        hint={share(totals.existing)}
      />
      <StatTile
        label="Boletos"
        value={shown(totals.tickets)}
        hint={perStore > 0 ? `Unos ${num(perStore)} por tienda` : 'Para el sorteo'}
      />
      <StatTile
        label="Tiendas"
        value={shown(totals.stores)}
        hint="Con participantes"
      />
    </StatRow>
  );
}
