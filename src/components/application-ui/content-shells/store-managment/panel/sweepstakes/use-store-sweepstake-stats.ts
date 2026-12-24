import type { RangePickerValue } from '@/components/base/range-picker-field';
import { sweepstakesClient } from '@/services/sweepstakes.service';
import { useMutation, useQuery } from '@tanstack/react-query';
import { differenceInCalendarDays, format, parseISO, subDays } from 'date-fns';
import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  dayRangeToIso,
  downloadCsv,
  participantsToCsv,
  type DailyPoint,
  type MethodCount,
  type MethodFilter,
  type RecentParticipation,
} from './constants';

const DEFAULT_DAYS = 30;

const defaultRange = (): RangePickerValue => ({
  startYmd: format(subDays(new Date(), DEFAULT_DAYS), 'yyyy-MM-dd'),
  endYmd: format(new Date(), 'yyyy-MM-dd'),
});

/**
 * Estado de filtros + datos de las estadísticas de registro de una tienda.
 * Todo lo que se ve (KPIs, gráficas, tabla y CSV) sale del mismo rango y método.
 */
export function useStoreSweepstakeStats(storeId: string, sweepstakeId?: string) {
  const [dateRange, setDateRange] = useState<RangePickerValue>(defaultRange);
  const [method, setMethod] = useState<MethodFilter>('all');

  const { startDate, endDate } = useMemo(() => dayRangeToIso(dateRange), [dateRange]);
  const methodParam = method === 'all' ? undefined : method;

  const metricsQuery = useQuery({
    queryKey: ['store-sweep-metrics', storeId, sweepstakeId, startDate, endDate, method],
    queryFn: () =>
      sweepstakesClient.getStoreMetrics(storeId, {
        sweepstakeId,
        startDate,
        endDate,
        method: methodParam,
      }),
    enabled: !!storeId,
    staleTime: 60_000,
  });

  // El endpoint diario sólo sabe de "últimos N días": se pide desde el inicio del
  // rango y aquí se recorta al fin, para que la gráfica siga al filtro de fechas.
  const days = dateRange.startYmd
    ? Math.max(1, differenceInCalendarDays(new Date(), parseISO(dateRange.startYmd)) + 1)
    : DEFAULT_DAYS;

  const dailyQuery = useQuery({
    queryKey: ['store-daily-metrics', storeId, sweepstakeId, days],
    queryFn: () => sweepstakesClient.getDailyMetrics({ storeId, sweepstakeId, days }),
    enabled: !!storeId,
    staleTime: 60_000,
  });

  const exportCsv = useMutation({
    mutationFn: async () => {
      const result = await sweepstakesClient.exportParticipants({
        storeId,
        sweepstakeId,
        startDate,
        endDate,
      });
      // El export del backend no filtra por método: se aplica aquí.
      const rows = methodParam ? result.rows.filter((r) => r.method === methodParam) : result.rows;
      if (!rows.length) throw new Error('No hay participantes para exportar con estos filtros.');
      downloadCsv(
        participantsToCsv(rows),
        `participantes_${storeId}_${dateRange.startYmd || 'todo'}_${dateRange.endYmd || 'hoy'}.csv`
      );
      return rows.length;
    },
    onSuccess: (count) => toast.success(`CSV descargado: ${count.toLocaleString('es')} participantes`),
    onError: (e: any) =>
      toast.error(e?.response?.data?.error || e?.message || 'No se pudo descargar el CSV.'),
  });

  const metrics = metricsQuery.data?.metrics;

  const byMethod = useMemo<MethodCount[]>(
    () =>
      Object.entries(metrics?.byMethod ?? {}).map(([m, v]) => ({
        method: m,
        // Los charts de MUI X revientan con undefined/NaN.
        count: Number.isFinite(Number(v)) ? Number(v) : 0,
      })),
    [metrics]
  );

  const daily = useMemo<DailyPoint[]>(() => {
    const { startYmd, endYmd } = dateRange;
    return (dailyQuery.data?.dailyMetrics ?? [])
      .filter((d) => (!startYmd || d.date >= startYmd) && (!endYmd || d.date <= endYmd))
      .map((d) => ({
        // Con rangos de más de un año el día/mes se repite: se agrega el año.
        label: format(parseISO(d.date), days > 365 ? 'dd/MM/yy' : 'dd/MM'),
        total: Number(methodParam ? d.methodBreakdown?.[methodParam] : d.total) || 0,
        newUsers: methodParam ? null : Number(d.newUsers) || 0,
      }));
  }, [dailyQuery.data, dateRange, methodParam, days]);

  return {
    dateRange,
    setDateRange,
    method,
    setMethod,
    total: metrics?.total ?? 0,
    newUsers: metrics?.newUsers ?? 0,
    existingUsers: metrics?.existingUsers ?? 0,
    byMethod,
    recent: (metrics?.recentParticipations ?? []) as RecentParticipation[],
    daily,
    loadingMetrics: metricsQuery.isLoading,
    loadingDaily: dailyQuery.isLoading,
    metricsError: metricsQuery.isError,
    retryMetrics: metricsQuery.refetch,
    exportCsv: () => exportCsv.mutate(),
    exporting: exportCsv.isPending,
  };
}
