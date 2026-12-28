'use client';

import {
  StatRow,
  StatTile,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import {
  money,
  num,
} from '@/components/application-ui/content-shells/store-managment/panel/sweepstakes/constants';
import { OPTIN_PRICE, type OptinGlobalStats } from '@/hooks/optin/useOptinMmsReport';

type Props = {
  stats: OptinGlobalStats;
  /** Ya hay números del período. Sin ellos va una raya, no un cero que parezca real. */
  ready: boolean;
};

/** Los cuatro números del período, sumando todas las tiendas activas. */
export default function OptinStats({ stats, ready }: Props) {
  const shown = (value: string) => (ready ? value : '—');
  const share = (count: number) =>
    ready && stats.total > 0 ? ` · ${Math.round((count / stats.total) * 100)}%` : '';

  return (
    <StatRow>
      <StatTile
        label="Registros"
        value={shown(num(stats.total))}
        hint="Clientes que se registraron"
      />
      <StatTile
        label="Con mensaje"
        value={shown(num(stats.sent))}
        hint={`Recibieron la confirmación${share(stats.sent)}`}
      />
      <StatTile
        label="Sin mensaje"
        value={shown(num(stats.skipped))}
        hint={`No se cobran${share(stats.skipped)}`}
      />
      <StatTile
        label="Costo estimado"
        value={shown(money(stats.cost))}
        hint={`A $${OPTIN_PRICE} por mensaje`}
      />
    </StatRow>
  );
}
