'use client';

import {
  StatRow,
  StatTile,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { RecaptureResponse } from '@/services/recapture.service';
import { num } from './recapture-model';

type Props = {
  totals: RecaptureResponse['totals'];
  /** La distancia con la que se buscaron las tiendas activas cercanas. */
  radiusMi: number;
};

/** Cuántos números están parados y cuántos tienen a dónde ir, en una sola fila. */
export default function RecaptureStats({ totals, radiusMi }: Props) {
  return (
    <StatRow min={140}>
      <StatTile
        label="Tiendas inactivas"
        value={num(totals.inactiveStores)}
        hint="Con números todavía activos"
      />
      <StatTile
        label="Números parados"
        value={num(totals.numbers)}
        hint="Hoy no reciben nada"
      />
      <StatTile
        label="Con tienda cerca"
        value={num(totals.reachableNumbers)}
        hint={`A ${radiusMi} millas o en su código postal`}
        tone="success"
      />
      <StatTile
        label="Sin tienda cerca"
        value={num(totals.isolatedNumbers)}
        hint="Prueba una distancia mayor"
      />
      <StatTile
        label="Invitaciones"
        value={num(totals.campaigns)}
        hint="Campañas de recaptura"
      />
    </StatRow>
  );
}
