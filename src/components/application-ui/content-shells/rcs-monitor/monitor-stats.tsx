'use client';

import {
  StatRow,
  StatTile,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { AnalyticsOverview } from '@/services/analytics.service';
import { formatNumber } from './format';

type Props = {
  overview?: AnalyticsOverview;
  /** La consulta falló: se dice en cada número en vez de dejar la raya sin explicación. */
  failed: boolean;
};

/** Los cuatro números que resumen el período: lo que salió y lo que volvió. */
export default function MonitorStats({ overview, failed }: Props) {
  // Sin dato todavía se pinta "—": un cero parecería real y la fila no salta al llegar.
  const value = (n?: number) => (overview ? formatNumber(n) : '—');
  const hint = (text: string) => (failed && !overview ? 'No se pudo cargar' : text);
  const kpis = overview?.kpis;

  return (
    <StatRow>
      <StatTile
        label="Mensajes"
        value={value(overview?.messaging.total)}
        hint={hint(
          overview
            ? `Enviados en campañas; ${overview.messaging.deliveryRate}% llegó al teléfono`
            : 'Enviados en campañas'
        )}
      />
      <StatTile
        label="Clientes"
        value={value(kpis?.uniqueCustomers)}
        hint={hint('Personas que mostraron su código en la tienda')}
      />
      <StatTile
        label="Compras"
        value={value(kpis?.confirmedPurchases)}
        hint={hint(
          kpis
            ? `Confirmadas en caja: ${kpis.conversionRate}% de ${formatNumber(
                kpis.totalScans
              )} códigos escaneados`
            : 'Confirmadas en caja'
        )}
      />
      <StatTile
        label="Puntos"
        value={value(kpis?.totalPoints)}
        hint={hint('Puntos de premio que ganaron los clientes')}
      />
    </StatRow>
  );
}
