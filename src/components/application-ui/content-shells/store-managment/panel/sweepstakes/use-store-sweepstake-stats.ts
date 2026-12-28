import type { RangePickerValue } from '@/components/base/range-picker-field';
import { sweepstakesClient } from '@/services/sweepstakes.service';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  buildDailySeries,
  dayRangeToIso,
  daysBackFor,
  DEFAULT_PERIOD,
  downloadCsv,
  num,
  participantsToCsv,
  periodRange,
  yesterdayTotal,
  type MethodCount,
  type MethodFilter,
  type Period,
  type PresetPeriod,
  type RecentParticipation,
} from './constants';

/**
 * Estado de filtros + datos de los registros de una tienda.
 * Todo lo que se ve (números, gráfico, lista, tabla y descarga) sale del mismo
 * sorteo, período y método.
 *
 * @param sweepstakeId Con sorteo: sólo ese. Sin sorteo: todos los de la tienda.
 * @param enabled      `false` mientras no se sabe cuál es el sorteo activo.
 */
export function useStoreSweepstakeStats(storeId: string, sweepstakeId?: string, enabled = true) {
  // Período y fechas van juntos: elegir un período fija las fechas, y tocar las
  // fechas a mano deja el período en "custom".
  const [filter, setFilter] = useState<{ period: Period; range: RangePickerValue }>(() => ({
    period: DEFAULT_PERIOD,
    range: periodRange(DEFAULT_PERIOD),
  }));
  const [method, setMethod] = useState<MethodFilter>('all');
  const { period, range: dateRange } = filter;

  const setPeriod = (next: PresetPeriod) => setFilter({ period: next, range: periodRange(next) });
  const setDateRange = (range: RangePickerValue) => setFilter({ period: 'custom', range });
  const resetFilters = () => {
    setPeriod(DEFAULT_PERIOD);
    setMethod('all');
  };

  const { startDate, endDate } = useMemo(() => dayRangeToIso(dateRange), [dateRange]);
  const methodParam = method === 'all' ? undefined : method;
  const ready = !!storeId && enabled;

  const metricsQuery = useQuery({
    queryKey: ['store-sweep-metrics', storeId, sweepstakeId, startDate, endDate, method],
    queryFn: () =>
      sweepstakesClient.getStoreMetrics(storeId, {
        sweepstakeId,
        startDate,
        endDate,
        method: methodParam,
      }),
    enabled: ready,
    staleTime: 60_000,
  });

  // El endpoint diario sólo sabe de "últimos N días": se pide desde el inicio del
  // rango (y al menos ayer) y aquí se recorta, para que el gráfico siga a las fechas.
  const days = daysBackFor(dateRange);

  const dailyQuery = useQuery({
    queryKey: ['store-daily-metrics', storeId, sweepstakeId, days],
    queryFn: () => sweepstakesClient.getDailyMetrics({ storeId, sweepstakeId, days }),
    enabled: ready,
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
    onSuccess: (count) => toast.success(`CSV descargado: ${num(count)} participantes`),
    onError: (e: any) =>
      toast.error(e?.response?.data?.error || e?.message || 'No se pudo descargar el CSV.'),
  });

  const metrics = metricsQuery.data?.metrics;
  const total = metrics?.total ?? 0;

  const byMethod = useMemo<MethodCount[]>(
    () =>
      Object.entries(metrics?.byMethod ?? {}).map(([m, v]) => ({
        method: m,
        count: Number.isFinite(Number(v)) ? Number(v) : 0,
      })),
    [metrics]
  );

  const dailyMetrics = dailyQuery.data?.dailyMetrics;
  const daily = useMemo(
    () => buildDailySeries(dailyMetrics ?? [], dateRange, methodParam),
    [dailyMetrics, dateRange, methodParam]
  );

  return {
    period,
    setPeriod,
    dateRange,
    setDateRange,
    method,
    setMethod,
    /** Hay fechas a mano o un método elegido: los números no son los del período normal. */
    hasExtraFilters: period === 'custom' || method !== 'all',
    resetFilters,
    total,
    newUsers: metrics?.newUsers ?? 0,
    existingUsers: metrics?.existingUsers ?? 0,
    /** Registros del período entre sus días (hoy incluido). */
    dailyAverage: daily.length ? Math.round(total / daily.length) : 0,
    /** `null` mientras el dato por día no cargó: no se muestra un cero que parezca real. */
    yesterday: dailyMetrics ? yesterdayTotal(dailyMetrics, methodParam) : null,
    byMethod,
    recent: (metrics?.recentParticipations ?? []) as RecentParticipation[],
    daily,
    loadingMetrics: metricsQuery.isLoading || !enabled,
    loadingDaily: dailyQuery.isLoading || !enabled,
    metricsError: metricsQuery.isError,
    dailyError: dailyQuery.isError,
    retryMetrics: metricsQuery.refetch,
    retryDaily: dailyQuery.refetch,
    exportCsv: () => exportCsv.mutate(),
    exporting: exportCsv.isPending,
  };
}
