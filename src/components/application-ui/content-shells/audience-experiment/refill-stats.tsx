'use client';

import {
  StatRow,
  StatTile,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { num, type RefillTotals } from './refill-model';

type Props = {
  totals: RefillTotals;
  /** El relleno está encendido: lo de hoy se repone solo. */
  active: boolean;
  ranToday: boolean;
};

function todayHint({ totals, active, ranToday }: Props) {
  if (ranToday) return 'Hoy ya se repuso';
  if (!active) return 'El relleno está apagado';
  const stores = totals.storesToday === 1 ? '1 tienda' : `${num(totals.storesToday)} tiendas`;
  return totals.today ? `Para ${stores}; se reponen solos hoy` : 'Hoy no toca nada';
}

/** El mes en cuatro números: lo perdido, lo que hay que reponer, lo repuesto y lo de hoy. */
export default function RefillStats(props: Props) {
  const { totals, ranToday } = props;
  const lossStores =
    totals.storesWithLoss === 1 ? '1 tienda' : `${num(totals.storesWithLoss)} tiendas`;

  return (
    <StatRow min={150}>
      <StatTile
        label="Perdidos este mes"
        value={num(totals.purged)}
        hint={`En ${lossStores}`}
      />
      <StatTile
        label="A reponer"
        value={num(totals.quota)}
        hint="Lo perdido más el extra"
      />
      <StatTile
        label="Ya repuestos"
        value={num(totals.added)}
        hint={`Faltan ${num(totals.quota - totals.added)}`}
        tone="success"
      />
      <StatTile
        label="Tocan hoy"
        value={num(totals.today)}
        hint={todayHint(props)}
        tone={totals.today && !ranToday ? 'warning' : 'neutral'}
      />
    </StatRow>
  );
}
