'use client';

import {
  StatRow,
  StatTile,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { formatCount } from './audience';
import type { StoresSummary } from './stores-map.domain';

type Props = {
  /** Números de las tiendas que pasan los filtros. */
  summary: StoresSummary;
  /** Todas las tiendas, sin filtrar. */
  totalStores: number;
  /** Mientras carga o si falló se pinta «—», nunca un cero que parece real. */
  ready: boolean;
};

/** Los cuatro números de lo que se está viendo en el mapa. */
export function StoresMapSummary({ summary, totalStores, ready }: Props) {
  const figure = (n: number) => (ready ? formatCount(n) : '—');

  return (
    <StatRow min={140}>
      <StatTile
        label="Tiendas"
        value={figure(summary.stores)}
        hint={
          summary.stores === totalStores
            ? 'Todas las tiendas'
            : `De ${formatCount(totalStores)} en total`
        }
      />
      <StatTile
        label="Activas"
        value={figure(summary.active)}
        hint={`Inactivas: ${figure(summary.stores - summary.active)}`}
      />
      <StatTile
        label="Clientes"
        value={figure(summary.customers)}
        hint="En estas tiendas"
      />
      <StatTile
        label="Sin ubicación"
        value={figure(summary.withoutLocation)}
        hint="No salen en el mapa"
      />
    </StatRow>
  );
}
