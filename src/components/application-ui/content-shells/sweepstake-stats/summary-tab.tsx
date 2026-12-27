'use client';

import {
  EmptyBlock,
  PanelCard,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { CardHead } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import { Box, Skeleton, useTheme } from '@mui/material';
import { seriesColors, DailyChartCard } from './daily-chart-card';
import { LoadError } from './data-list';
import { ShareBars, type Share } from './share-bars';
import { sortStores, type StoreMetric } from './store-metrics';
import type { SweepstakeStatsState } from './use-sweepstake-stats';

const TOP = 5;

function TopStoresCard({ stores, loading }: { stores: StoreMetric[]; loading: boolean }) {
  const colors = seriesColors(useTheme());
  const sorted = sortStores(stores, 'totalParticipations');
  const rest = sorted.slice(TOP).reduce((sum, s) => sum + (s.totalParticipations || 0), 0);
  const shares: Share[] = sorted.slice(0, TOP).map((s) => ({
    key: String(s.storeId),
    label: s.storeName || 'Tienda sin nombre',
    value: s.totalParticipations || 0,
    color: colors.newUsers,
  }));
  if (rest > 0) {
    shares.push({ key: 'rest', label: 'Las demás tiendas', value: rest, color: colors.existing });
  }

  return (
    <PanelCard sx={{ flex: '1 1 300px', minWidth: 0 }}>
      <CardHead
        title="Tiendas con más boletos"
        hint="Qué parte del total entregó cada una, con los filtros de arriba."
      />
      {loading ? (
        <Skeleton
          variant="rounded"
          height={220}
          sx={{ m: 2.25 }}
        />
      ) : shares.length > 0 ? (
        <ShareBars shares={shares} />
      ) : (
        <EmptyBlock
          title="Ninguna tienda con participantes"
          hint="Prueba con otras fechas u otra forma de registro."
        />
      )}
    </PanelCard>
  );
}

/** Cómo va el sorteo: registros por día y las tiendas que más aportan. */
export function SummaryTab({ stats }: { stats: SweepstakeStatsState }) {
  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: 2 }}>
      {stats.daysFailed ? (
        <Box sx={{ flex: '999 1 480px' }}>
          <LoadError
            what="los registros por día"
            onRetry={stats.refresh}
          />
        </Box>
      ) : (
        <DailyChartCard
          points={stats.days}
          loading={stats.daysLoading}
          hint="Siempre los últimos 30 días del sorteo: los filtros de arriba no lo cambian."
        />
      )}
      <TopStoresCard
        stores={stats.stores}
        loading={stats.loading}
      />
    </Box>
  );
}
