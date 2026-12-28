'use client';

import { useActiveSweepstake } from '@/components/application-ui/active-sweeptake/use-active-sweepstake';
import { Alert, Button, Stack } from '@mui/material';
import { useState } from 'react';
import { StatRow, StatTile } from '../../panel-kit';
import { num } from './constants';
import DailyRegistrationsCard from './DailyRegistrationsCard';
import MethodShareCard from './MethodShareCard';
import RecentParticipationsTable from './RecentParticipationsTable';
import StatsToolbar, { type Scope } from './StatsToolbar';
import { useStoreSweepstakeStats } from './use-store-sweepstake-stats';

interface Props {
  storeId: string;
}

/**
 * Cuánta gente se registra: pestañas de sorteo y período, los 4 números, el
 * gráfico por día, por dónde entran y los últimos registros. Todo sale del
 * mismo filtro, así los bloques nunca se contradicen.
 */
export default function StoreSweepstakeStats({ storeId }: Props) {
  const active = useActiveSweepstake(storeId);
  const [pickedScope, setPickedScope] = useState<Scope>('active');
  // Sin sorteo activo no hay "sólo el activo": se muestran todos. Mientras carga
  // no se sabe, así que la pestaña elegida no cambia (ni se pide nada todavía).
  const hasActive = active.isLoading || !!active.currentId;
  const scope: Scope = hasActive ? pickedScope : 'all';

  const stats = useStoreSweepstakeStats(
    storeId,
    scope === 'active' ? active.currentId : undefined,
    !active.isLoading
  );

  /** Mientras carga o si falló no se pinta un cero que parezca real. */
  const shown = (value: number) =>
    stats.loadingMetrics || stats.metricsError ? '—' : num(value);

  return (
    <Stack gap={2}>
      <StatsToolbar
        scope={scope}
        onScopeChange={setPickedScope}
        hasActiveSweepstake={hasActive}
        period={stats.period}
        onPeriodChange={stats.setPeriod}
        dateRange={stats.dateRange}
        onDateRangeChange={stats.setDateRange}
        method={stats.method}
        onMethodChange={stats.setMethod}
        hasExtraFilters={stats.hasExtraFilters}
        onResetFilters={stats.resetFilters}
        onExport={stats.exportCsv}
        exporting={stats.exporting}
      />

      {stats.metricsError && (
        <Alert
          severity="error"
          action={
            <Button
              color="inherit"
              size="small"
              onClick={() => stats.retryMetrics()}
            >
              Reintentar
            </Button>
          }
        >
          No se pudieron cargar los registros. Vuelve a intentarlo.
        </Alert>
      )}

      <StatRow min={180}>
        <StatTile
          label="Registros"
          value={shown(stats.total)}
          hint={
            stats.period === 'custom'
              ? 'En las fechas elegidas'
              : 'En el período elegido, hoy incluido'
          }
        />
        <StatTile
          label="Clientes nuevos"
          value={shown(stats.newUsers)}
          hint="Primera vez en la base"
        />
        <StatTile
          label="Ya registrados"
          value={shown(stats.existingUsers)}
          hint="Volvieron a participar"
        />
        <StatTile
          label="Promedio por día"
          value={shown(stats.dailyAverage)}
          hint={`Ayer: ${stats.yesterday === null ? '—' : num(stats.yesterday)}`}
        />
      </StatRow>

      <Stack
        direction="row"
        flexWrap="wrap"
        alignItems="stretch"
        gap={2}
      >
        <DailyRegistrationsCard
          points={stats.daily}
          loading={stats.loadingDaily}
          error={stats.dailyError}
          onRetry={() => stats.retryDaily()}
        />
        <MethodShareCard
          byMethod={stats.byMethod}
          loading={stats.loadingMetrics}
        />
      </Stack>

      <RecentParticipationsTable
        rows={stats.recent}
        total={stats.total}
        loading={stats.loadingMetrics}
      />
    </Stack>
  );
}
