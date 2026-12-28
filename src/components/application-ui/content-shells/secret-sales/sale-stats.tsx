'use client';

import { StatRow, StatTile } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { saleCounts } from './constants';

interface Props {
  /** Sin dato todavía (cargando) no se pasa nada. */
  counts?: ReturnType<typeof saleCounts>;
}

/** Cómo va la tienda: cuántas ventas secretas en cada estado y cuánta gente dejó sus datos. */
export function SaleStats({ counts }: Props) {
  // Sin dato todavía se pinta "—": un cero parecería real y la fila no salta al llegar.
  const count = (key: keyof ReturnType<typeof saleCounts>) =>
    counts ? counts[key].toLocaleString('es-US') : '—';

  return (
    <StatRow min={130}>
      <StatTile
        label="Vigentes"
        value={count('active')}
        hint="Se pueden ver hoy"
      />
      <StatTile
        label="Programadas"
        value={count('scheduled')}
        hint="Empiezan después"
      />
      <StatTile
        label="Vencidas"
        value={count('expired')}
        hint="Ya pasó su fecha"
      />
      <StatTile
        label="Personas"
        value={count('people')}
        hint="Dejaron sus datos"
      />
    </StatRow>
  );
}
