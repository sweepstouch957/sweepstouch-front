'use client';

import {
  StatRow,
  StatTile,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { EventStoreTotals } from '@/services/sweepstakes.service';
import { count } from './constants';

/** Los totales de todos los eventos, desde el principio. */
export default function EventStats({ totals }: { totals?: EventStoreTotals }) {
  const show = (n?: number) => (totals ? count(n ?? 0) : '—');
  return (
    <StatRow>
      <StatTile
        label="Eventos"
        value={show(totals?.eventos)}
        hint={`${show(totals?.activos)} en curso`}
      />
      <StatTile
        label="Participantes"
        value={show(totals?.numeros)}
        hint="En todos los eventos"
      />
      <StatTile
        label="Clientes nuevos"
        value={show(totals?.nuevos)}
        hint={`${show(totals?.existentes)} ya eran clientes`}
      />
      <StatTile
        label="Dueños o gerentes"
        value={show(totals?.ownerManager)}
        hint={`${show(totals?.sellerBrand)} vendedores o marcas`}
      />
    </StatRow>
  );
}
