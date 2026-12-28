import { format } from 'date-fns';
import esLocale from 'date-fns/locale/es';

type DateInput = string | Date | null | undefined;

/**
 * Día de calendario (`YYYY-MM-DD`) de una fecha del perfil.
 *
 * Contrato, factura, firma, aniversario, pausas e instalación se guardan a
 * medianoche UTC: son días, no momentos. Se leen por su día UTC; en hora local
 * salían un día antes para cualquiera al oeste de Greenwich.
 */
export const toInputDate = (value: DateInput): string => {
  if (!value) return '';
  const date = typeof value === 'string' ? new Date(value) : value;
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
};

/** El mismo día de calendario como `Date` local (para pickers y para formatear). */
export const toCalendarDate = (value: DateInput): Date | null => {
  const day = toInputDate(value);
  return day ? new Date(`${day}T12:00:00`) : null;
};

const label = (date: Date) => format(date, 'd MMM yyyy', { locale: esLocale });

/** "22 dic 2026" para una fecha de calendario; "—" si no hay. */
export const calendarDateLabel = (value: DateInput): string => {
  const date = toCalendarDate(value);
  return date ? label(date) : '—';
};

/** Un momento real (cuándo se subió algo): ese sí va en hora local. */
export const momentLabel = (value: DateInput): string => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : label(date);
};

/** Hoy como día de calendario local. */
export const todayInput = (): string => format(new Date(), 'yyyy-MM-dd');

/** Antigüedad desde el inicio de contrato, en palabras: "2 años", "5 meses". */
export const formatAge = (value: DateInput): string => {
  const start = toCalendarDate(value);
  if (!start) return '—';
  const now = new Date();
  let months = (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth());
  if (now.getDate() < start.getDate()) months -= 1;
  if (months < 0) return '—';
  if (months === 0) return 'Este mes';
  const years = Math.floor(months / 12);
  if (years === 0) return `${months} ${months === 1 ? 'mes' : 'meses'}`;
  return `${years} ${years === 1 ? 'año' : 'años'}`;
};

export type PauseState = 'current' | 'upcoming' | 'past';

/** Una pausa está en curso sólo entre su inicio y su fin (los dos días incluidos). */
export const pauseState = (
  pause: { startDate?: DateInput; endDate?: DateInput },
  today: string = todayInput()
): PauseState => {
  const start = toInputDate(pause.startDate);
  const end = toInputDate(pause.endDate);
  if (start && start > today) return 'upcoming';
  if (end && end < today) return 'past';
  return 'current';
};
