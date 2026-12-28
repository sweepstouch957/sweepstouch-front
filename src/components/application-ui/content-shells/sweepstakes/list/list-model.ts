/** El listado de sorteos sin React: estados, orden, fechas y lo que se le pide al servidor. */
import type { PaginatedSweepstakesFilters } from '@/hooks/fetching/sweepstakes/useSweepstakes';
import type { Sweepstakes } from '@/services/sweepstakes.service';
import { addDays, differenceInCalendarDays, endOfMonth, format } from 'date-fns';

/* ─── Estado ──────────────────────────────────────────────────────────────── */

/** Los tres que existen en el servidor. "Todos" manda vacío. */
export const STATUS_OPTIONS = [
  { value: 'in progress', label: 'En curso' },
  { value: 'completed', label: 'Terminados' },
  { value: 'cancelled', label: 'Cancelados' },
  { value: '', label: 'Todos' },
] as const;
export type StatusValue = (typeof STATUS_OPTIONS)[number]['value'];

type Tone = 'neutral' | 'success' | 'warning' | 'error' | 'info';

/** Cómo va el sorteo, contando las fechas: "en curso" en el servidor incluye los que no empiezan. */
export function statusOf(
  s: Pick<Sweepstakes, 'status' | 'startDate'>,
  now = new Date()
): { label: string; tone: Tone } {
  const status = (s.status || '').trim().toLowerCase();
  if (status === 'completed') return { label: 'Terminado', tone: 'neutral' };
  if (status === 'cancelled') return { label: 'Cancelado', tone: 'error' };
  if (s.startDate && new Date(s.startDate) > now) return { label: 'Por empezar', tone: 'info' };
  return { label: 'En curso', tone: 'success' };
}

/** "Termina hoy", "Faltan 3 días"… sólo cuando falta poco; si no, vacío. */
export function endingSoon(s: Pick<Sweepstakes, 'status' | 'endDate'>, now = new Date()) {
  if (s.status !== 'in progress' || !s.endDate) return '';
  const days = differenceInCalendarDays(new Date(s.endDate), now);
  if (days < 0 || days > 7) return '';
  if (days === 0) return 'Termina hoy';
  return days === 1 ? 'Termina mañana' : `Faltan ${days} días`;
}

/* ─── Orden y fecha ───────────────────────────────────────────────────────── */

export const SORT_OPTIONS = [
  { value: 'endSoon', label: 'Los que terminan primero', sortBy: 'endDate', sortOrder: 'asc' },
  { value: 'recent', label: 'Los más nuevos', sortBy: 'createdAt', sortOrder: 'desc' },
  { value: 'oldest', label: 'Los más antiguos', sortBy: 'createdAt', sortOrder: 'asc' },
  { value: 'participants', label: 'Con más participantes', sortBy: 'participants', sortOrder: 'desc' },
  { value: 'stores', label: 'Con más tiendas', sortBy: 'stores', sortOrder: 'desc' },
] as const;
export type SortValue = (typeof SORT_OPTIONS)[number]['value'];

export const END_OPTIONS = [
  { value: 'any', label: 'Cualquier fecha' },
  { value: 'week', label: 'En los próximos 7 días' },
  { value: 'month', label: 'Este mes' },
  { value: 'custom', label: 'Elegir fechas…' },
] as const;
export type EndValue = (typeof END_OPTIONS)[number]['value'];

export type ListFilters = {
  search: string;
  status: StatusValue;
  end: EndValue;
  endFrom: string;
  endTo: string;
  sort: SortValue;
};

export const DEFAULT_FILTERS: ListFilters = {
  search: '',
  status: 'in progress',
  end: 'any',
  endFrom: '',
  endTo: '',
  sort: 'recent',
};

const day = (date: Date) => format(date, 'yyyy-MM-dd');

export function endRange({ end, endFrom, endTo }: ListFilters, now = new Date()) {
  if (end === 'week') return { endFrom: day(now), endTo: day(addDays(now, 7)) };
  if (end === 'month') return { endFrom: day(new Date(now.getFullYear(), now.getMonth(), 1)), endTo: day(endOfMonth(now)) };
  return end === 'custom' ? { endFrom, endTo } : { endFrom: '', endTo: '' };
}

export function toQuery(filters: ListFilters, page: number, limit: number): PaginatedSweepstakesFilters {
  const { sortBy, sortOrder } = SORT_OPTIONS.find((o) => o.value === filters.sort);
  return { status: filters.status, q: filters.search.trim(), ...endRange(filters), page, limit, sortBy, sortOrder };
}

/** Lo que achica la lista además del estado, que siempre está a la vista. */
export const hasExtraFilters = (f: ListFilters) => !!f.search.trim() || f.end !== 'any';

export function emptyMessage(filters: ListFilters) {
  const place = STATUS_OPTIONS.find((o) => o.value === filters.status);
  const where = filters.status ? ` en «${place.label}»` : '';
  if (filters.search.trim())
    return { title: `Nada con «${filters.search.trim()}»${where}`, hint: 'Prueba con el nombre del sorteo, el de la tienda o el código de la tienda.' };
  if (filters.end !== 'any')
    return { title: `Ningún sorteo termina en esas fechas${where}`, hint: 'Cambia las fechas o quita los filtros.' };
  return { title: `No hay sorteos${where}`, hint: 'Crea uno con el botón «Nuevo sorteo».' };
}

/* ─── Pasos ───────────────────────────────────────────────────────────────── */

export const TOTAL_STEPS = 7;
export const stepsDone = (s: Pick<Sweepstakes, 'checklistProgress'>) =>
  Math.min(TOTAL_STEPS, Math.max(0, s.checklistProgress ?? 0));
