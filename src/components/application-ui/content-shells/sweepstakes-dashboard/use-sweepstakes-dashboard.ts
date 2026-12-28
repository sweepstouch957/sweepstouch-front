'use client';

import type { Method } from '@/components/application-ui/content-shells/sweepstake-stats/constants';
import type { DayPoint } from '@/components/application-ui/content-shells/sweepstake-stats/daily-chart-card';
import { usePeriod } from '@/components/application-ui/content-shells/sweepstake-stats/use-period';
import { sweepstakesClient } from '@/services/sweepstakes.service';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import type { StatusFilter, SweepstakeRow } from './constants';

const MINUTE = 1000 * 60;
const TREND_DAYS = 14;

/** Sin fechas el servidor cuenta desde el primer día. */
const allDates = () => ({ startYmd: '', endYmd: '' });

type TrendDay = { date: string; count: number; newUsers: number };

/** Los sorteos con sus filtros: lista, totales y registros por día. */
export function useSweepstakesList() {
  const period = usePeriod(allDates);
  const [status, setStatus] = useState<StatusFilter>('all');
  const [method, setMethod] = useState<Method>('all');
  const dateRange = period.range;

  const query = useQuery({
    queryKey: ['dashboards', 'sweepstakes', 'ceo', { status, method, dateRange }],
    queryFn: async () => {
      const params: Parameters<typeof sweepstakesClient.getCeoDashboard>[0] = {};
      if (status !== 'all') params.status = status;
      if (method !== 'all') params.method = method;
      if (dateRange.startYmd) params.startDate = dateRange.startYmd;
      if (dateRange.endYmd) params.endDate = dateRange.endYmd;
      const res = await sweepstakesClient.getCeoDashboard(params);
      return { data: res.data || [], globalTrend: res.globalTrend || [] };
    },
    staleTime: MINUTE * 3,
    refetchInterval: MINUTE * 3,
  });

  const sweepstakes: SweepstakeRow[] = query.data?.data ?? [];
  const trend: TrendDay[] = query.data?.globalTrend ?? [];
  const participants = sweepstakes.reduce((sum, s) => sum + (s.totalParticipants || 0), 0);
  const newUsers = sweepstakes.reduce((sum, s) => sum + (s.totalNewUsers || 0), 0);

  return {
    period,
    status,
    setStatus,
    method,
    setMethod,
    hasFilters: period.choice !== 'all' || status !== 'all' || method !== 'all',
    clearFilters: () => {
      period.choose('all');
      setStatus('all');
      setMethod('all');
    },
    sweepstakes,
    totals: { participants, newUsers, existing: participants - newUsers },
    days: trend.slice(-TREND_DAYS).map(
      (d): DayPoint => ({
        date: d.date,
        newUsers: d.newUsers,
        existing: d.count - d.newUsers,
      })
    ),
    loading: query.isLoading,
    refreshing: query.isFetching,
    /** Con datos de antes se siguen mostrando, aunque falle la actualización. */
    failed: query.isError && !query.data,
    refresh: () => query.refetch(),
  };
}

export type SweepstakesListState = ReturnType<typeof useSweepstakesList>;

/** Cómo va hoy: registros del día y tiendas que necesitan atención. */
export function useTodayNumbers() {
  const live = { staleTime: MINUTE * 2, refetchInterval: MINUTE * 2 };
  const daily = useQuery({
    queryKey: ['audience', 'daily-total'],
    queryFn: () => sweepstakesClient.getAudienceDailyTotal(),
    ...live,
  });
  const stores = useQuery({
    queryKey: ['audience', 'stores-status'],
    queryFn: () => sweepstakesClient.getActiveStoresStatus(),
    ...live,
  });

  return {
    daily: daily.data,
    summary: stores.data?.summary,
    storesToCheck: (stores.data?.data ?? []).filter((s) => s.status !== 'ok'),
    storesLoading: stores.isLoading,
    storesFailed: stores.isError && !stores.data,
    retryStores: () => stores.refetch(),
  };
}

export type TodayNumbersState = ReturnType<typeof useTodayNumbers>;
