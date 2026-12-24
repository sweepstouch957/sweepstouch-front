'use client';

import { StatRow, StatTile } from '@/components/application-ui/content-shells/store-managment/panel-kit';

interface Props {
  stats: { total: number; active: number; pending: number; completed: number; loading: boolean };
}

/** Cuántos anuncios hay y en qué estado, en una sola fila. */
export function AdStats({ stats }: Props) {
  // Sin dato todavía se pinta "—": un cero parecería real y la fila no salta al llegar.
  const count = (value: number) => (stats.loading ? '—' : value.toLocaleString('es-US'));

  return (
    <StatRow min={130}>
      <StatTile
        label="Todos"
        value={count(stats.total)}
        hint="Sumando los tres grupos"
      />
      <StatTile
        label="Activos"
        value={count(stats.active)}
        hint="Se muestran hoy"
      />
      <StatTile
        label="Programados"
        value={count(stats.pending)}
        hint="Empiezan después"
      />
      <StatTile
        label="Terminados"
        value={count(stats.completed)}
        hint="Ya pasó su fecha"
      />
    </StatRow>
  );
}
