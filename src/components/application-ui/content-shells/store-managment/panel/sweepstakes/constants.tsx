import type { RangePickerValue } from '@/components/base/range-picker-field';
import type { DailyMetric, ExportedParticipant } from '@/services/sweepstakes.service';
import {
  differenceInCalendarDays,
  eachDayOfInterval,
  format,
  isSameYear,
  parseISO,
  startOfMonth,
  subDays,
} from 'date-fns';
import { es } from 'date-fns/locale';

/* ══════════ Números ══════════ */

/** Cifras como en el resto del panel: 3,218. */
export const num = (n?: number | null) => Math.round(Number(n) || 0).toLocaleString('en-US');

/** Dinero con centavos: $66.69. */
export const money = (n: number) =>
  `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/* ══════════ Por dónde se registran ══════════ */

export type MethodFilter = 'all' | 'qr' | 'web' | 'tablet' | 'promotor' | 'referral' | 'pinpad';

export const METHOD_OPTIONS: { value: Exclude<MethodFilter, 'all'>; label: string }[] = [
  { value: 'tablet', label: 'Tablet' },
  { value: 'qr', label: 'Código QR' },
  { value: 'web', label: 'Página web' },
  { value: 'promotor', label: 'Promotoras' },
  { value: 'referral', label: 'Referidos' },
  { value: 'pinpad', label: 'Pinpad' },
];

const METHOD_LABELS: Record<string, string> = Object.fromEntries(
  METHOD_OPTIONS.map((o) => [o.value, o.label])
);

/** Nombre legible del método; lo que no se conoce se muestra tal cual llega. */
export const methodLabel = (method?: string | null) =>
  method ? METHOD_LABELS[method] ?? method : '—';

/* ══════════ Fechas ══════════ */

const YMD = 'yyyy-MM-dd';

/** Fecha de hoy (YYYY-MM-DD) en la hora de las tiendas, no en UTC. */
export const nyToday = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date());

/** YYYY-MM-DD del día local de una fecha guardada. */
export const toLocalYmd = (value: string | Date) => format(new Date(value), YMD);

/**
 * Rango de días → instantes para el backend. El fin va al último milisegundo del
 * día: mandado como `YYYY-MM-DD` el backend lo leía como las 00:00 y dejaba fuera
 * el día completo (el reporte nunca contaba hoy).
 */
export const dayRangeToIso = ({ startYmd, endYmd }: RangePickerValue) => ({
  startDate: startYmd ? new Date(`${startYmd}T00:00:00`).toISOString() : undefined,
  endDate: endYmd ? new Date(`${endYmd}T23:59:59.999`).toISOString() : undefined,
});

/* ══════════ Período ══════════ */

/** `custom` = fechas elegidas a mano en «Otras fechas y filtros». */
export type Period = '7d' | '14d' | 'month' | 'custom';
export type PresetPeriod = Exclude<Period, 'custom'>;

export const PERIOD_OPTIONS: { value: PresetPeriod; label: string }[] = [
  { value: '7d', label: '7 días' },
  { value: '14d', label: '14 días' },
  { value: 'month', label: 'Este mes' },
];

export const DEFAULT_PERIOD: PresetPeriod = '14d';

/** Días que se muestran cuando no hay fecha de inicio. */
const FALLBACK_DAYS = 30;

/** Las fechas de un período; siempre terminan hoy, con hoy incluido. */
export function periodRange(period: PresetPeriod, now = new Date()): RangePickerValue {
  const start = period === 'month' ? startOfMonth(now) : subDays(now, period === '7d' ? 6 : 13);
  return { startYmd: format(start, YMD), endYmd: format(now, YMD) };
}

/** Los días del rango, uno por uno. Nunca pasa de hoy: el futuro no tiene registros. */
export function rangeDays({ startYmd, endYmd }: RangePickerValue, now = new Date()): string[] {
  const today = format(now, YMD);
  const end = endYmd && endYmd < today ? endYmd : today;
  const start = startYmd || format(subDays(parseISO(end), FALLBACK_DAYS - 1), YMD);
  if (start > end) return [];
  return eachDayOfInterval({ start: parseISO(start), end: parseISO(end) }).map((d) =>
    format(d, YMD)
  );
}

/** Cuántos días hay que pedirle al backend ("últimos N") para cubrir el rango y ayer. */
export function daysBackFor(range: RangePickerValue, now = new Date()): number {
  const first = rangeDays(range, now)[0];
  return first ? Math.max(2, differenceInCalendarDays(now, parseISO(first)) + 1) : FALLBACK_DAYS;
}

/* ══════════ Tipos de la vista ══════════ */

/** Fila de "Últimos registros" (el service la entrega sin tipar). */
export interface RecentParticipation {
  id?: string;
  participantNumber?: number | null;
  customerId?: string | null;
  customer?: { phone?: string } | null;
  method?: string | null;
  isNewUser?: boolean;
  registeredAt?: string;
}

export interface MethodCount {
  method: string;
  count: number;
}

/** Una barra de "Registros por día". */
export interface DailyPoint {
  date: string;
  label: string;
  total: number;
  /** El día todavía no termina: su número sigue subiendo. */
  isToday: boolean;
}

const dayTotal = (metric: DailyMetric | undefined, method?: string) =>
  Number(method ? metric?.methodBreakdown?.[method] : metric?.total) || 0;

/**
 * Una barra por cada día del rango. El backend sólo devuelve los días con
 * registros: los que faltan valen 0, para que el gráfico no salte fechas.
 */
export function buildDailySeries(
  metrics: DailyMetric[],
  range: RangePickerValue,
  method?: string,
  now = new Date()
): DailyPoint[] {
  const byDate = new Map(metrics.map((m) => [m.date, m]));
  const today = format(now, YMD);
  const days = rangeDays(range, now);
  // Con más de un año el día/mes se repite: se agrega el año.
  const labelFormat = days.length > 365 ? "d MMM ''yy" : 'd MMM';
  return days.map((date) => ({
    date,
    label: format(parseISO(date), labelFormat, { locale: es }),
    total: dayTotal(byDate.get(date), method),
    isToday: date === today,
  }));
}

/** Registros de ayer, con el mismo filtro de método. */
export function yesterdayTotal(metrics: DailyMetric[], method?: string, now = new Date()): number {
  const yesterday = format(subDays(now, 1), YMD);
  return dayTotal(
    metrics.find((m) => m.date === yesterday),
    method
  );
}

/** Reparto por método, de mayor a menor, con su porcentaje del total. */
export function methodShares(byMethod: MethodCount[]) {
  const total = byMethod.reduce((sum, m) => sum + m.count, 0);
  return byMethod
    .filter((m) => m.count > 0)
    .sort((a, b) => b.count - a.count)
    .map((m) => ({
      method: m.method,
      label: methodLabel(m.method),
      count: m.count,
      pct: total ? Math.round((m.count / total) * 100) : 0,
    }));
}

/** "Hoy, 4:12 pm" · "Ayer, 3:20 pm" · "12 dic, 3:20 pm". */
export function whenLabel(value?: string | null, now = new Date()): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const time = format(date, 'h:mm aaa');
  const daysAgo = differenceInCalendarDays(now, date);
  if (daysAgo === 0) return `Hoy, ${time}`;
  if (daysAgo === 1) return `Ayer, ${time}`;
  const day = format(date, isSameYear(date, now) ? 'd MMM' : 'd MMM yyyy', { locale: es });
  return `${day}, ${time}`;
}

/* ══════════ CSV ══════════ */

const csvCell = (value: unknown) => `"${String(value ?? '').replace(/"/g, '""')}"`;

export function participantsToCsv(rows: ExportedParticipant[]): string {
  const headers = ['#', 'Teléfono', 'Método', 'Tipo usuario', 'Cupón', 'Fecha registro'];
  const lines = rows.map((r, i) =>
    [
      i + 1,
      r.phone || '',
      methodLabel(r.method),
      r.isNewUser ? 'Nuevo' : 'Existente',
      r.coupon || 'N/A',
      r.registeredAt ? format(new Date(r.registeredAt), 'dd/MM/yyyy HH:mm') : '',
    ]
      .map(csvCell)
      .join(',')
  );
  return [headers.map(csvCell).join(','), ...lines].join('\n');
}

export function downloadCsv(csv: string, filename: string) {
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
