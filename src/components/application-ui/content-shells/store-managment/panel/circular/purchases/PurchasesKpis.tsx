'use client';

import {
  StatRow,
  StatTile,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { PurchasesResponse } from '@/services/shopping-lists.service';
import { money } from '../shared';

/** Los cinco números de las compras, en una sola fila. */
export default function PurchasesKpis({ totals }: { totals: PurchasesResponse['totals'] }) {
  return (
    <StatRow min={140}>
      <StatTile
        label="Recibos"
        value={totals.receipts.toLocaleString('es')}
        hint="escaneados por clientes"
      />
      <StatTile
        label="Aceptados"
        value={totals.success.toLocaleString('es')}
      />
      <StatTile
        label="Rechazados"
        value={totals.failed.toLocaleString('es')}
      />
      <StatTile
        label="Puntos dados"
        value={totals.pointsAwarded.toLocaleString('es')}
      />
      <StatTile
        label="Gasto"
        value={money(totals.spend)}
        hint="según los recibos"
      />
    </StatRow>
  );
}
