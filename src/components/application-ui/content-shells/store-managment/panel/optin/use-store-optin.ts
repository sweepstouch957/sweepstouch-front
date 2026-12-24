import { campaignClient } from '@/services/campaing.service';
import { useQueries, useQuery } from '@tanstack/react-query';
import { endOfDay, endOfMonth, format, startOfMonth, subMonths } from 'date-fns';
import { es } from 'date-fns/locale';
import { useCallback, useMemo, useState } from 'react';

/** Precio con el que se estima el costo (el del MMS de confirmación). */
export const OPTIN_PRICE = 0.0585;

/** Alto de una barra en % del máximo, con un mínimo visible y sin pasar nunca del 100%. */
export const barHeight = (value: number, max: number, minVisible: number) =>
  value > 0 && max > 0 ? Math.min(100, Math.max((value / max) * 100, minVisible)) : 0;

export type Preset = 'current' | 'last1' | 'last2' | 'last3' | 'custom';

export const PRESETS: { value: Exclude<Preset, 'custom'>; label: string; monthsAgo: number }[] = [
  { value: 'current', label: 'Este mes', monthsAgo: 0 },
  { value: 'last1', label: 'Mes anterior', monthsAgo: 1 },
  { value: 'last2', label: 'Hace 2 meses', monthsAgo: 2 },
  { value: 'last3', label: 'Hace 3 meses', monthsAgo: 3 },
];

const TREND_MONTHS = 6;
const MINUTE = 60_000;

export interface TrendMonth {
  key: string;
  label: string;
  sent: number;
  skipped: number;
  cost: number;
  loading: boolean;
  /** Falló la carga: no hay dato, que no es lo mismo que cero. */
  error: boolean;
}

/** Periodo elegido + conteos de confirmaciones de opt-in de una tienda. */
export function useStoreOptin(storeId: string) {
  const [startDate, setStartDate] = useState<Date>(() => startOfMonth(new Date()));
  const [endDate, setEndDate] = useState<Date>(() => endOfDay(new Date()));
  const [activePreset, setActivePreset] = useState<Preset>('current');

  const applyPreset = useCallback((preset: Exclude<Preset, 'custom'>) => {
    const now = new Date();
    const monthsAgo = PRESETS.find((p) => p.value === preset)?.monthsAgo ?? 0;
    const month = subMonths(now, monthsAgo);
    setStartDate(startOfMonth(month));
    setEndDate(monthsAgo === 0 ? endOfDay(now) : endOfMonth(month));
    setActivePreset(preset);
  }, []);

  const pickStart = useCallback((date: Date) => {
    setStartDate(date);
    setActivePreset('custom');
  }, []);

  const pickEnd = useCallback((date: Date) => {
    // Fin de día: el último día elegido entra completo.
    setEndDate(endOfDay(date));
    setActivePreset('custom');
  }, []);

  const startISO = startDate.toISOString();
  const endISO = endDate.toISOString();

  const periodQuery = useQuery({
    queryKey: ['optin-store-period', storeId, startISO, endISO],
    queryFn: () => campaignClient.getOptinMmsCount({ startDate: startISO, endDate: endISO, storeId }),
    staleTime: 5 * MINUTE,
    placeholderData: (prev) => prev,
    retry: false,
    enabled: !!storeId,
  });

  const trendMonths = useMemo(() => {
    const now = new Date();
    return Array.from({ length: TREND_MONTHS }, (_, i) => {
      const monthsAgo = TREND_MONTHS - 1 - i;
      const month = subMonths(now, monthsAgo);
      return {
        key: format(month, 'yyyy-MM'),
        label: format(month, 'MMM', { locale: es }),
        start: startOfMonth(month).toISOString(),
        end: (monthsAgo === 0 ? endOfDay(now) : endOfMonth(month)).toISOString(),
        isCurrent: monthsAgo === 0,
      };
    });
  }, []);

  const trendQueries = useQueries({
    queries: trendMonths.map((m) => ({
      queryKey: ['optin-trend', storeId, m.key],
      queryFn: () => campaignClient.getOptinMmsCount({ startDate: m.start, endDate: m.end, storeId }),
      // El mes en curso sigue moviéndose: se refresca igual que los KPIs para que no se contradigan.
      staleTime: (m.isCurrent ? 5 : 60) * MINUTE,
      gcTime: 2 * 60 * MINUTE,
      retry: false,
      enabled: !!storeId,
    })),
  });

  const trend: TrendMonth[] = trendMonths.map((m, i) => ({
    key: m.key,
    label: m.label,
    sent: trendQueries[i]?.data?.sent ?? 0,
    skipped: trendQueries[i]?.data?.skipped ?? 0,
    cost: trendQueries[i]?.data?.estimatedCost ?? 0,
    loading: trendQueries[i]?.isLoading ?? true,
    error: trendQueries[i]?.isError ?? false,
  }));

  const data = periodQuery.isError ? undefined : periodQuery.data;
  const total = data?.total ?? 0;
  const sent = data?.sent ?? 0;
  const skipped = data?.skipped ?? 0;

  const periodLabel =
    activePreset === 'custom'
      ? `${format(startDate, 'dd MMM', { locale: es })} — ${format(endDate, 'dd MMM yyyy', { locale: es })}`
      : activePreset === 'current'
        ? 'Mes actual'
        : PRESETS.find((p) => p.value === activePreset)?.label ?? '';

  return {
    startDate,
    endDate,
    activePreset,
    applyPreset,
    pickStart,
    pickEnd,
    periodLabel,
    /** Hay dato del periodo (cargó bien). Sin dato los KPIs muestran "—", no ceros. */
    hasData: !!data,
    sent,
    skipped,
    total,
    cost: data?.estimatedCost ?? 0,
    sentRate: total > 0 ? Math.round((sent / total) * 100) : 0,
    skipRate: total > 0 ? Math.round((skipped / total) * 100) : 0,
    isLoading: periodQuery.isLoading,
    isFetching: periodQuery.isFetching,
    isError: periodQuery.isError,
    retry: periodQuery.refetch,
    trend,
    /** Escala de las barras: el mayor valor de cualquiera de las dos series. */
    trendMax: Math.max(1, ...trend.map((m) => Math.max(m.sent, m.skipped))),
  };
}
