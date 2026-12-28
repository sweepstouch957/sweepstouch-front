import {
  differenceInCalendarDays,
  endOfMonth,
  endOfWeek,
  format,
  isToday,
  isValid,
  isYesterday,
  startOfMonth,
  startOfWeek,
  subWeeks,
} from 'date-fns';
import { es } from 'date-fns/locale';
import { useState } from 'react';
import { currentWeekRange, fromYMD, toYMD, type YmdRange } from '@/utils/ymd-range';

/** No hay registros de cajeras anteriores a esta fecha. */
export const FIRST_DAY_WITH_DATA = '2025-11-03';

export type PeriodPreset = 'week' | 'lastWeek' | 'month' | 'custom';

export const PERIOD_OPTIONS = [
  { value: 'week', label: 'Esta semana' },
  { value: 'lastWeek', label: 'Semana pasada' },
  { value: 'month', label: 'Este mes' },
  { value: 'custom', label: 'Otro rango' },
] as const;

const WEEK = { weekStartsOn: 1 } as const;

/** Días que cubre cada período fijo. Las semanas van de lunes a domingo. */
export function presetRange(preset: Exclude<PeriodPreset, 'custom'>, today = new Date()): YmdRange {
  if (preset === 'month') return { start: toYMD(startOfMonth(today)), end: toYMD(endOfMonth(today)) };
  const anchor = preset === 'lastWeek' ? subWeeks(today, 1) : today;
  return { start: toYMD(startOfWeek(anchor, WEEK)), end: toYMD(endOfWeek(anchor, WEEK)) };
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/**
 * El período en palabras: «Lun 21 – dom 27 dic» para una semana, «1 – 31 dic» para un
 * mes. El mes y el año sólo se repiten cuando cambian de un extremo al otro.
 */
export function formatPeriod(range: YmdRange, today = new Date()): string {
  const start = fromYMD(range.start);
  const end = fromYMD(range.end);
  if (!isValid(start) || !isValid(end)) return `${range.start} – ${range.end}`;

  const weekday = differenceInCalendarDays(end, start) < 7 ? 'EEE ' : '';
  const sameYear = start.getFullYear() === end.getFullYear();
  const sameMonth = sameYear && start.getMonth() === end.getMonth();
  const year = sameYear && end.getFullYear() === today.getFullYear() ? '' : ' yyyy';
  const to = format(end, `${weekday}d MMM${year}`, { locale: es });
  if (range.start === range.end) return capitalize(to);

  const from = format(start, `${weekday}d${sameMonth ? '' : ' MMM'}${sameYear ? '' : ' yyyy'}`, { locale: es });
  return capitalize(`${from} – ${to}`);
}

/** Cuándo se registró un número: «Hoy, 4:12 pm», «Ayer, 6:41 pm» o «21 dic, 5:02 pm». */
export function formatWhen(value?: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (!isValid(date)) return '—';
  const time = format(date, 'h:mm a').toLowerCase();
  if (isToday(date)) return `Hoy, ${time}`;
  if (isYesterday(date)) return `Ayer, ${time}`;
  return `${format(date, 'd MMM yyyy', { locale: es })}, ${time}`;
}

/**
 * Período de la sección: uno fijo (se calcula con la fecha de hoy) o un rango a mano.
 * Al pasar a «Otro rango» se parte del período que ya estaba a la vista.
 */
export function usePeriod() {
  const [preset, setPreset] = useState<PeriodPreset>('week');
  const [custom, setCustom] = useState<YmdRange>(currentWeekRange);
  const range = preset === 'custom' ? custom : presetRange(preset);

  const choosePreset = (next: PeriodPreset) => {
    if (next === 'custom') setCustom(range);
    setPreset(next);
  };

  return { preset, range, choosePreset, setCustomRange: setCustom };
}
