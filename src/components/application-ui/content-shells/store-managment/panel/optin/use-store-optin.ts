import { campaignClient } from '@/services/campaing.service';
import type { Store } from '@/services/store.service';
import { useQueries, useQuery } from '@tanstack/react-query';
import { endOfDay, endOfMonth, format, startOfMonth, subMonths } from 'date-fns';
import { es } from 'date-fns/locale';
import { useCallback, useMemo, useState } from 'react';

/** Lo que recibe el cliente al registrarse. */
export type OptinMode = NonNullable<Store['optinConfirmation']>;

/** Precio del mensaje con imagen: con él se estimó siempre el costo del opt-in. */
export const OPTIN_PRICE = 0.0585;

/** Tarifa estándar por registro de cada opción (la misma de Facturación). */
export const OPTIN_PRICES: Record<OptinMode, number> = { mms: OPTIN_PRICE, sms: 0.019, none: 0 };

/**
 * Precio con el que se estima el costo. Con «Nada» no se manda nada nuevo; si el
 * período trae mensajes, salieron con la opción de antes y se estiman como imagen.
 */
export const costPriceFor = (mode: OptinMode) => OPTIN_PRICES[mode] || OPTIN_PRICE;

/** Alto de una barra en % del máximo, con un mínimo visible y sin pasar nunca del 100%. */
export const barHeight = (value: number, max: number, minVisible: number) =>
  value > 0 && max > 0 ? Math.min(100, Math.max((value / max) * 100, minVisible)) : 0;

/** Altos de una barra apilada (sin mensaje sobre con mensaje): juntas nunca pasan del 100%. */
export function stackHeights(sent: number, skipped: number, max: number) {
  const skippedHeight = barHeight(skipped, max, 3);
  return { skipped: skippedHeight, sent: Math.min(barHeight(sent, max, 3), 100 - skippedHeight) };
}

export type Preset = 'current' | 'last1' | 'last2' | 'last3' | 'custom';

export const PRESETS: { value: Exclude<Preset, 'custom'>; label: string; monthsAgo: number }[] = [
  { value: 'current', label: 'Este mes', monthsAgo: 0 },
  { value: 'last1', label: 'Mes pasado', monthsAgo: 1 },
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

/**
 * Período elegido + registros con y sin mensaje de confirmación de una tienda.
 *
 * @param price Precio por mensaje con el que se estima el costo.
 */
export function useStoreOptin(storeId: string, price = OPTIN_PRICE) {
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
      // El mes en curso sigue moviéndose: se refresca igual que los números para que no se contradigan.
      staleTime: (m.isCurrent ? 5 : 60) * MINUTE,
      gcTime: 2 * 60 * MINUTE,
      retry: false,
      enabled: !!storeId,
    })),
  });

  const trend: TrendMonth[] = trendMonths.map((m, i) => {
    const sent = trendQueries[i]?.data?.sent ?? 0;
    return {
      key: m.key,
      label: m.label,
      sent,
      skipped: trendQueries[i]?.data?.skipped ?? 0,
      cost: sent * price,
      loading: trendQueries[i]?.isLoading ?? true,
      error: trendQueries[i]?.isError ?? false,
    };
  });

  const data = periodQuery.isError ? undefined : periodQuery.data;
  const total = data?.total ?? 0;
  const sent = data?.sent ?? 0;

  return {
    startDate,
    endDate,
    activePreset,
    applyPreset,
    pickStart,
    pickEnd,
    /** Hay dato del período (cargó bien). Sin dato los números muestran "—", no ceros. */
    hasData: !!data,
    sent,
    skipped: data?.skipped ?? 0,
    total,
    cost: sent * price,
    sentRate: total > 0 ? Math.round((sent / total) * 100) : 0,
    isLoading: periodQuery.isLoading,
    isError: periodQuery.isError,
    retry: periodQuery.refetch,
    trend,
    /** Escala de las barras apiladas: el mes con más registros. */
    trendMax: Math.max(1, ...trend.map((m) => m.sent + m.skipped)),
  };
}
