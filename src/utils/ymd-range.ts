import {
  addDays, differenceInCalendarDays, endOfWeek, format, formatISO, isValid, parseISO, startOfWeek,
} from 'date-fns';
import { es } from 'date-fns/locale';

/** Rango de fechas como días locales 'YYYY-MM-DD' (sin hora ni zona), ambos incluidos. */
export interface YmdRange {
  start: string;
  end: string;
}

export const toYMD = (date: Date): string => formatISO(date, { representation: 'date' });

/**
 * 'YYYY-MM-DD' → medianoche LOCAL de ese día.
 * `new Date('YYYY-MM-DD')` lo interpreta como UTC y en América cae en el día anterior.
 */
export const fromYMD = (ymd: string): Date => parseISO(ymd);

const WEEK = { weekStartsOn: 1 } as const;

/** Lunes a domingo de la semana en curso. */
export function currentWeekRange(): YmdRange {
  const now = new Date();
  return { start: toYMD(startOfWeek(now, WEEK)), end: toYMD(endOfWeek(now, WEEK)) };
}

/** Último día elegible: el domingo de la semana en curso. */
export const currentWeekEnd = (): Date => endOfWeek(new Date(), WEEK);

/** Si el texto no es una fecha se devuelve tal cual, en vez de romper la pantalla. */
export function formatYmd(ymd: string, pattern = 'dd MMM yyyy'): string {
  const date = fromYMD(ymd);
  return isValid(date) ? format(date, pattern, { locale: es }) : ymd;
}

export const formatRangeLabel = (range: YmdRange): string =>
  `${formatYmd(range.start)} — ${formatYmd(range.end)}`;

/**
 * Mueve el rango un período completo hacia atrás (-1) o adelante (+1) sin salirse de
 * [min, max]. Devuelve null cuando ya no hay hacia dónde moverse.
 */
export function shiftRange(
  range: YmdRange,
  direction: -1 | 1,
  bounds: { min: Date; max: Date }
): YmdRange | null {
  const start = fromYMD(range.start);
  const end = fromYMD(range.end);
  const days = differenceInCalendarDays(end, start) + 1;
  const nextStart = addDays(start, direction * days);
  const nextEnd = addDays(end, direction * days);
  if (nextStart > bounds.max || nextEnd < bounds.min) return null;
  return {
    start: toYMD(nextStart < bounds.min ? bounds.min : nextStart),
    end: toYMD(nextEnd > bounds.max ? bounds.max : nextEnd),
  };
}
