import type { AnalyticsFilters } from '@/services/analytics.service';

export type GroupBy = NonNullable<AnalyticsFilters['groupBy']>;
export type PeriodKey = 'all' | '7d' | '30d' | '90d' | 'custom';
export type DateRange = { from?: string; to?: string };

export const PERIODS: ReadonlyArray<{ value: PeriodKey; label: string; days?: number }> = [
  { value: 'all', label: 'Todo' },
  { value: '7d', label: '7 días', days: 7 },
  { value: '30d', label: '30 días', days: 30 },
  { value: '90d', label: '90 días', days: 90 },
  { value: 'custom', label: 'Elegir fechas' },
];

export const GROUP_OPTIONS: ReadonlyArray<{ value: GroupBy; label: string }> = [
  { value: 'day', label: 'Por día' },
  { value: 'week', label: 'Por semana' },
  { value: 'month', label: 'Por mes' },
];

/** Los últimos N días contados desde este momento. */
export function rangeFromDays(days: number, now = new Date()): DateRange {
  return {
    from: new Date(now.getTime() - days * 86_400_000).toISOString(),
    to: now.toISOString(),
  };
}

/** Rango con el que arranca cada opción: «Todo» y «Elegir fechas» empiezan sin fechas. */
export function rangeForPeriod(period: PeriodKey, now = new Date()): DateRange {
  const days = PERIODS.find((option) => option.value === period)?.days;
  return days ? rangeFromDays(days, now) : {};
}
