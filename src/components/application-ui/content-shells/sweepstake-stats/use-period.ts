'use client';

import type { RangePickerValue } from '@/components/base/range-picker-field';
import { addDays, format, startOfMonth, subDays } from 'date-fns';
import { useState } from 'react';

export type PeriodChoice = 'all' | 'week' | 'days30' | 'month' | 'custom';
type Preset = Exclude<PeriodChoice, 'all' | 'custom'>;

export const PERIOD_CHOICES: { value: PeriodChoice; label: string }[] = [
  { value: 'all', label: 'Todas las fechas' },
  { value: 'week', label: 'Últimos 7 días' },
  { value: 'days30', label: 'Últimos 30 días' },
  { value: 'month', label: 'Este mes' },
  { value: 'custom', label: 'Elegir las fechas yo' },
];

const ymd = (date: Date) => format(date, 'yyyy-MM-dd');

/** El backend lee el fin como las 00:00 de ese día: para contar hoy se manda mañana. */
export const tomorrowYmd = (now = new Date()) => ymd(addDays(now, 1));

export function presetRange(preset: Preset, now = new Date()): RangePickerValue {
  const start = {
    week: subDays(now, 6),
    days30: subDays(now, 29),
    month: startOfMonth(now),
  }[preset];
  return { startYmd: ymd(start), endYmd: tomorrowYmd(now) };
}

/** Las fechas elegidas. `allDates` es el rango que se consulta con «Todas las fechas». */
export function usePeriod(allDates: () => RangePickerValue) {
  const [choice, setChoice] = useState<PeriodChoice>('all');
  const [range, setRange] = useState<RangePickerValue>(allDates);

  const choose = (next: PeriodChoice) => {
    setChoice(next);
    // «Elegir las fechas yo» arranca desde lo que ya se estaba viendo.
    if (next === 'custom') return;
    setRange(next === 'all' ? allDates() : presetRange(next));
  };

  return {
    choice,
    range,
    choose,
    pickStart: (date: Date) => setRange((r) => ({ ...r, startYmd: ymd(date) })),
    pickEnd: (date: Date) => setRange((r) => ({ ...r, endYmd: ymd(date) })),
  };
}

export type PeriodState = ReturnType<typeof usePeriod>;
