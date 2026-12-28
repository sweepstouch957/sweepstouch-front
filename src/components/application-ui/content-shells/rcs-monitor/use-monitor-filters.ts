'use client';

import type { AnalyticsFilters } from '@/services/analytics.service';
import type { Store } from '@/services/store.service';
import { useMemo, useState } from 'react';
import { rangeForPeriod, type DateRange, type GroupBy, type PeriodKey } from './period';

/**
 * Los filtros de toda la pantalla: una tienda (o todas) y un período. Antes cada
 * vista tenía su propio buscador de tienda y sus propias fechas, y había que
 * elegir lo mismo dos veces.
 */
export function useMonitorFilters() {
  const [store, setStore] = useState<Store | null>(null);
  const [period, setPeriod] = useState<PeriodKey>('all');
  const [range, setRange] = useState<DateRange>({});
  // Sin elegir, el servidor agrupa por día; no se manda hasta que alguien lo cambia.
  const [groupBy, setGroupBy] = useState<GroupBy | undefined>(undefined);

  const pickPeriod = (next: PeriodKey) => {
    setPeriod(next);
    setRange(rangeForPeriod(next));
  };

  const setDate = (edge: keyof DateRange, value: string) =>
    setRange((current) => ({ ...current, [edge]: value || undefined }));

  const clear = () => {
    setStore(null);
    pickPeriod('all');
  };

  /** Sólo las fechas: lo que reciben las vistas que agregan la tienda por su cuenta. */
  const dates = useMemo<AnalyticsFilters>(() => ({ from: range.from, to: range.to }), [range]);
  const filters = useMemo<AnalyticsFilters>(
    () => ({ storeId: store?._id, ...dates, groupBy }),
    [store, dates, groupBy]
  );

  return {
    store,
    setStore,
    period,
    pickPeriod,
    range,
    setDate,
    groupBy: groupBy ?? 'day',
    setGroupBy,
    filters,
    dates,
    hasFilters: !!store || period !== 'all',
    clear,
  };
}

export type MonitorFilters = ReturnType<typeof useMonitorFilters>;
