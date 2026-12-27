'use client';

import { Segmented } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { Box, Button, Stack } from '@mui/material';
import { useState } from 'react';
import { plural } from './constants';
import { LoadError } from './data-list';
import { FilterBar } from './filter-bar';
import { ParticipantsTab } from './participants-tab';
import { StatsHeader } from './stats-header';
import { StatsNumbers } from './stats-numbers';
import { StoresTab } from './stores-tab';
import { SummaryTab } from './summary-tab';
import { useParticipantsExport } from './use-participants-export';
import { useSweepstakeStats } from './use-sweepstake-stats';

type Tab = 'summary' | 'stores' | 'participants';

const TABS: { value: Tab; label: string }[] = [
  { value: 'summary', label: 'Resumen' },
  { value: 'stores', label: 'Por tienda' },
  { value: 'participants', label: 'Participantes' },
];

/** Resultados de un sorteo: cuánta gente se registró, en qué tiendas y quiénes son. */
export default function SweepstakeStats({ sweepstakeId }: { sweepstakeId: string }) {
  const [tab, setTab] = useState<Tab>('summary');
  const stats = useSweepstakeStats(sweepstakeId);
  const { range } = stats.period;
  // Si fallaron, el aviso de arriba lo dice: una lista vacía parecería un resultado.
  const hasNumbers = stats.ready || !stats.failed;
  const download = useParticipantsExport(sweepstakeId, range);

  return (
    <Stack gap={2}>
      <StatsHeader
        sweepstakeId={sweepstakeId}
        sweepstake={stats.sweepstake}
        loading={stats.sweepstakeLoading}
        exporting={download.isPending}
        onExport={() => download.mutate()}
      />

      {stats.failed && (
        <LoadError
          what="los números del sorteo"
          onRetry={stats.refresh}
        />
      )}

      <StatsNumbers
        totals={stats.totals}
        ready={stats.ready}
      />

      <FilterBar
        period={stats.period}
        method={stats.method}
        onMethodChange={stats.setMethod}
        active={stats.hasFilters}
        onClear={stats.clearFilters}
        result={
          stats.ready
            ? plural(stats.totals.registrations, 'participante', 'participantes')
            : stats.failed
              ? 'Sin resultados por ahora'
              : 'Buscando…'
        }
      />

      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
        <Segmented
          ariaLabel="Qué ver del sorteo"
          value={tab}
          onChange={setTab}
          options={TABS}
        />
        <Button
          color="inherit"
          onClick={stats.refresh}
          disabled={stats.refreshing}
          title="Los números se actualizan solos cada minuto"
          sx={{
            ml: { sm: 'auto' },
            px: 1,
            fontSize: 12.5,
            fontWeight: 600,
            textTransform: 'none',
            color: 'text.secondary',
          }}
        >
          {stats.refreshing
            ? 'Actualizando…'
            : `Actualizar${stats.updatedAt ? ` · última vez ${stats.updatedAt}` : ''}`}
        </Button>
      </Box>

      {hasNumbers && tab === 'summary' && <SummaryTab stats={stats} />}
      {hasNumbers && tab === 'stores' && (
        <StoresTab
          sweepstakeId={sweepstakeId}
          stores={stats.stores}
          loading={stats.loading}
        />
      )}
      {tab === 'participants' && (
        <ParticipantsTab
          // Otras fechas son otra lista: se empieza por la primera página.
          key={`${range.startYmd}/${range.endYmd}`}
          sweepstakeId={sweepstakeId}
          range={range}
          methodFiltered={stats.method !== 'all'}
        />
      )}
    </Stack>
  );
}
