/**
 * Fechas y horas de la agenda. El backend manda el día como "2026-01-12" o como ISO
 * completo y la hora aparte como "15:00"; acá se convierten a algo que se pueda leer.
 */
import { addMinutes, format, isPast, isToday, isValid } from 'date-fns';
import { es } from 'date-fns/locale';

/** Cada horario disponible dura una hora: el backend sólo guarda la hora de inicio. */
const SLOT_MINUTES = 60;

export type Meridiem = 'AM' | 'PM';

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** "2026-01-12" se lee como día local: con `new Date()` saldría el día anterior en América. */
function parseLocalDate(value?: string): Date | null {
  if (!value) return null;
  const dayOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const date = dayOnly
    ? new Date(Number(dayOnly[1]), Number(dayOnly[2]) - 1, Number(dayOnly[3]))
    : new Date(value);
  return isValid(date) ? date : null;
}

function formatWith(value: string | undefined, pattern: string): string {
  const date = parseLocalDate(value);
  return date ? capitalize(format(date, pattern, { locale: es })) : 'Sin fecha';
}

/** "12 de enero de 2026". */
export const formatDay = (value?: string) => formatWith(value, "d 'de' MMMM 'de' yyyy");

/** "Lunes 12 de enero de 2026". */
export const formatWeekday = (value?: string) => formatWith(value, "EEEE d 'de' MMMM 'de' yyyy");

export const isOnToday = (value?: string) => {
  const date = parseLocalDate(value);
  return Boolean(date) && isToday(date);
};

export const meridiemOf = (time: string): Meridiem =>
  Number(time.split(':')[0] || 0) >= 12 ? 'PM' : 'AM';

/** "15:00" → "3:00 PM". */
export function formatTime(time?: string): string {
  if (!time) return 'Hora por definir';
  const [rawHour, minute = '00'] = time.split(':');
  return `${Number(rawHour) % 12 || 12}:${minute.padStart(2, '0')} ${meridiemOf(time)}`;
}

/** Pasa una hora de 24 h a la mañana o a la tarde sin tocar los minutos. */
export function withMeridiem(time: string, meridiem: Meridiem): string {
  if (!time) return '';
  const [rawHour, minute = '00'] = time.split(':');
  const hour = (Number(rawHour) % 12) + (meridiem === 'PM' ? 12 : 0);
  return `${String(hour).padStart(2, '0')}:${minute.padStart(2, '0')}`;
}

/** Hora en que termina un horario disponible, en 24 h ("09:00" → "10:00"). */
export function slotEndTime(time: string): string {
  const start = new Date(`2000-01-01T${time}:00`);
  return isValid(start) ? format(addMinutes(start, SLOT_MINUTES), 'HH:mm') : time;
}

/** "9:00 AM a 10:00 AM". */
export const formatSlotRange = (time: string) =>
  `${formatTime(time)} a ${formatTime(slotEndTime(time))}`;

/** Para ordenar: milisegundos del día (y de la hora, si la hay). */
export function toTimestamp(date?: string, time?: string): number {
  if (!date) return 0;
  const moment = time ? new Date(`${date.split('T')[0]}T${time}:00`) : parseLocalDate(date);
  return moment && isValid(moment) ? moment.getTime() : 0;
}

/** Ya pasó. El día de hoy todavía cuenta, a cualquier hora; sin fecha se toma como pasada. */
export function hasPassed(date?: string, time?: string): boolean {
  if (!date) return true;
  const day = date.split('T')[0];
  const moment = time ? new Date(`${day}T${time}`) : parseLocalDate(day);
  if (!moment || !isValid(moment)) return false;
  return !isToday(moment) && isPast(moment);
}

/** Día de una cita como lo pide un `<input type="date">`. */
export function dateInputValue(value?: string): string {
  const date = parseLocalDate(value);
  return date ? format(date, 'yyyy-MM-dd') : '';
}

/** Hora de una cita como la pide un `<input type="time">`. */
export function timeInputValue(scheduledAt?: string, time?: string): string {
  if (scheduledAt) {
    const date = new Date(scheduledAt);
    return isValid(date) ? format(date, 'HH:mm') : '';
  }
  return time ? time.slice(0, 5) : '';
}
