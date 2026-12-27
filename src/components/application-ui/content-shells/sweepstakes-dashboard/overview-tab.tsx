'use client';

import {
  EmptyBlock,
  PanelCard,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { CardHead } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import { plural } from '@/components/application-ui/content-shells/sweepstake-stats/constants';
import {
  DailyChartCard,
  seriesColors,
} from '@/components/application-ui/content-shells/sweepstake-stats/daily-chart-card';
import { ShareBars } from '@/components/application-ui/content-shells/sweepstake-stats/share-bars';
import { Box, Skeleton, useTheme } from '@mui/material';
import type { SweepstakesListState } from './use-sweepstakes-dashboard';

/** Todos los sorteos juntos: registros por día y cuántos son clientes nuevos. */
export function OverviewTab({
  totals,
  days,
  loading,
}: Pick<SweepstakesListState, 'totals' | 'days' | 'loading'>) {
  const colors = seriesColors(useTheme());

  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: 2 }}>
      <DailyChartCard
        points={days}
        loading={loading}
        hint="Los 14 días más recientes dentro de las fechas elegidas, con todos los sorteos sumados."
      />
      <PanelCard sx={{ flex: '1 1 300px', minWidth: 0 }}>
        <CardHead
          title="Clientes nuevos y de siempre"
          hint={
            loading
              ? 'Con los filtros elegidos.'
              : `${plural(totals.participants, 'participante', 'participantes')} con los filtros elegidos.`
          }
        />
        {loading ? (
          <Skeleton
            variant="rounded"
            height={90}
            sx={{ m: 2.25 }}
          />
        ) : totals.participants > 0 ? (
          <ShareBars
            shares={[
              {
                key: 'new',
                label: 'Clientes nuevos',
                value: totals.newUsers,
                color: colors.newUsers,
              },
              {
                key: 'existing',
                label: 'Ya eran clientes',
                value: totals.existing,
                color: colors.existing,
              },
            ]}
          />
        ) : (
          <EmptyBlock
            title="Sin participantes"
            hint="Prueba con otras fechas u otra forma de registro."
          />
        )}
      </PanelCard>
    </Box>
  );
}
