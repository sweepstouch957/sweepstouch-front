'use client';

import {
  kitButton,
  PageHeader,
  Segmented,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { plural } from '@/components/application-ui/content-shells/sweepstake-stats/constants';
import { LoadError } from '@/components/application-ui/content-shells/sweepstake-stats/data-list';
import {
  FilterBar,
  FilterSelect,
} from '@/components/application-ui/content-shells/sweepstake-stats/filter-bar';
import { Button, Stack } from '@mui/material';
import { useState } from 'react';
import { STATUS_CHOICES, type StatusFilter } from './constants';
import { OverviewTab } from './overview-tab';
import { StoresToCheckTab } from './stores-to-check-tab';
import { SweepstakesTab } from './sweepstakes-tab';
import { TodayNumbers } from './today-numbers';
import { useSweepstakesList, useTodayNumbers } from './use-sweepstakes-dashboard';

type Tab = 'overview' | 'sweepstakes' | 'stores';

/** Métricas de sorteos: cómo va hoy, cómo va cada sorteo y qué tiendas necesitan ayuda. */
export default function SweepstakesDashboard() {
  const [tab, setTab] = useState<Tab>('overview');
  const list = useSweepstakesList();
  const today = useTodayNumbers();
  const toCheck = today.storesToCheck.length;

  return (
    <Stack gap={2}>
      <PageHeader
        eyebrow="Métricas"
        title="Resultados de los sorteos"
        description="Cuánta gente se registra hoy, cómo va cada sorteo y qué tiendas necesitan ayuda."
        actions={
          <Button
            onClick={list.refresh}
            disabled={list.refreshing}
            title="Los números se actualizan solos cada 3 minutos"
            sx={kitButton.outline}
          >
            {list.refreshing ? 'Actualizando…' : 'Actualizar'}
          </Button>
        }
      />

      <TodayNumbers
        daily={today.daily}
        summary={today.summary}
      />

      <Segmented
        ariaLabel="Qué ver de los sorteos"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'overview', label: 'Resumen' },
          { value: 'sweepstakes', label: 'Por sorteo' },
          { value: 'stores', label: `Tiendas por revisar${toCheck ? ` (${toCheck})` : ''}` },
        ]}
      />

      {tab === 'stores' ? (
        <StoresToCheckTab
          stores={today.storesToCheck}
          loading={today.storesLoading}
          failed={today.storesFailed}
          onRetry={today.retryStores}
        />
      ) : (
        <>
          <FilterBar
            period={list.period}
            method={list.method}
            onMethodChange={list.setMethod}
            active={list.hasFilters}
            onClear={list.clearFilters}
            result={list.failed ? '' : list.loading ? 'Buscando…' : plural(list.sweepstakes.length, 'sorteo', 'sorteos')}
          >
            <FilterSelect<StatusFilter>
              label="Qué sorteos"
              value={list.status}
              options={STATUS_CHOICES}
              onChange={list.setStatus}
            />
          </FilterBar>

          {list.failed ? (
            <LoadError
              what="los sorteos"
              onRetry={list.refresh}
            />
          ) : tab === 'overview' ? (
            <OverviewTab
              totals={list.totals}
              days={list.days}
              loading={list.loading}
            />
          ) : (
            <SweepstakesTab
              sweepstakes={list.sweepstakes}
              loading={list.loading}
            />
          )}
        </>
      )}
    </Stack>
  );
}
