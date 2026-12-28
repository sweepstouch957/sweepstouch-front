'use client';

import { useSweepstake } from '@/hooks/fetching/sweepstakes/useSweepstakesById';
import { sweepstakesClient } from '@/services/sweepstakes.service';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { useMemo, useState } from 'react';
import type { Method } from './constants';
import type { DayPoint } from './daily-chart-card';
import { mergeStores, sumOf } from './store-metrics';
import { tomorrowYmd, usePeriod } from './use-period';

const LIVE = { staleTime: 30_000, refetchInterval: 60_000 };

const allDates = () => ({ startYmd: '2025-05-01', endYmd: tomorrowYmd() });

/** Los números de un sorteo con sus filtros. Se actualizan solos cada minuto. */
export function useSweepstakeStats(sweepstakeId: string) {
  const period = usePeriod(allDates);
  const [method, setMethod] = useState<Method>('all');
  const { startYmd, endYmd } = period.range;

  const { data: sweepstake, isLoading: sweepstakeLoading } = useSweepstake(sweepstakeId);

  const metrics = useQuery({
    queryKey: ['sweepstake-metrics', sweepstakeId, method, startYmd, endYmd],
    queryFn: () =>
      sweepstakesClient.getRegistrationsByStore({
        startDate: startYmd,
        endDate: endYmd,
        method: method === 'all' ? undefined : method,
        sweepstakeId,
      }),
    enabled: !!sweepstakeId,
    ...LIVE,
  });

  const daily = useQuery({
    queryKey: ['sweepstake-daily', sweepstakeId],
    queryFn: () => sweepstakesClient.getDailyMetrics({ sweepstakeId, days: 30 }),
    enabled: !!sweepstakeId,
    ...LIVE,
  });

  const stores = useMemo(() => mergeStores(metrics.data?.stores ?? []), [metrics.data?.stores]);
  const days: DayPoint[] = (daily.data?.dailyMetrics ?? []).map((d) => ({
    date: d.date,
    newUsers: d.newUsers,
    existing: d.existingUsers,
  }));

  return {
    sweepstake,
    sweepstakeLoading,
    period,
    method,
    setMethod,
    hasFilters: period.choice !== 'all' || method !== 'all',
    clearFilters: () => {
      period.choose('all');
      setMethod('all');
    },
    /** Ya hay números que mostrar. */
    ready: !!metrics.data,
    loading: metrics.isLoading,
    refreshing: metrics.isFetching,
    failed: metrics.isError,
    refresh: () => {
      metrics.refetch();
      daily.refetch();
    },
    updatedAt: metrics.dataUpdatedAt ? format(metrics.dataUpdatedAt, 'h:mm aaa') : null,
    stores,
    totals: {
      registrations: metrics.data?.totalRegistrations ?? 0,
      newNumbers: metrics.data?.totalNewNumbers ?? 0,
      existing: metrics.data?.totalExistingNumbers ?? 0,
      tickets: sumOf(stores, 'totalParticipations'),
      stores: stores.length,
    },
    days,
    daysLoading: daily.isLoading,
    daysFailed: daily.isError && !daily.data,
  };
}

export type SweepstakeStatsState = ReturnType<typeof useSweepstakeStats>;
