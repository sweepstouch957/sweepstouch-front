import type { NsaRole } from '@/services/sweepstakes.service';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';

/* ─── Por dónde se registraron ────────────────────────────────────────────── */

export type Method = 'all' | 'qr' | 'web' | 'tablet' | 'promotor' | 'referral' | 'pinpad';

export const METHOD_CHOICES: { value: Method; label: string }[] = [
  { value: 'all', label: 'De cualquier forma' },
  { value: 'tablet', label: 'En la tablet de la tienda' },
  { value: 'qr', label: 'Con el código QR' },
  { value: 'web', label: 'En la página web' },
  { value: 'promotor', label: 'Con una promotora' },
  { value: 'referral', label: 'Invitados por otro cliente' },
  { value: 'pinpad', label: 'En el teclado de la caja' },
];

/** «En la tablet de la tienda». Lo que no se conoce se muestra tal cual llega. */
export const methodText = (method?: string | null) =>
  METHOD_CHOICES.find((m) => m.value !== 'all' && m.value === method)?.label ?? method ?? '—';

/** Sólo en los sorteos de feria (NSA): quién dijo ser la persona al registrarse. */
export const ROLE_TEXT: Record<NsaRole, string> = {
  owner_manager: 'Dueño o encargado',
  seller_brand: 'Vendedor o marca',
};

/* ─── El sorteo ───────────────────────────────────────────────────────────── */

type Tone = 'neutral' | 'success' | 'warning' | 'error';

const STATUS: Record<string, { label: string; tone: Tone }> = {
  'in progress': { label: 'En curso', tone: 'success' },
  active: { label: 'En curso', tone: 'success' },
  completed: { label: 'Terminado', tone: 'neutral' },
  finished: { label: 'Terminado', tone: 'neutral' },
  cancelled: { label: 'Cancelado', tone: 'error' },
  draft: { label: 'Borrador', tone: 'warning' },
};

export const statusInfo = (status?: string) =>
  STATUS[(status ?? '').trim().toLowerCase()] ?? { label: 'Sin estado', tone: 'neutral' as Tone };

const longDay = (value?: string) => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? format(date, 'd MMM yyyy', { locale: es }) : '';
};

/** «Del 1 dic 2026 al 31 dic 2026». */
export function datesText(start?: string, end?: string) {
  const from = longDay(start);
  const to = longDay(end);
  if (from && to) return `Del ${from} al ${to}`;
  if (from) return `Desde el ${from}`;
  return to ? `Hasta el ${to}` : 'Sin fechas';
}

/** «26 dic», desde un YYYY-MM-DD leído como día local (no UTC: saldría el día anterior). */
export const dayLabel = (ymd: string) => format(parseISO(ymd), 'd MMM', { locale: es });

export const percent = (part: number, total: number) =>
  total > 0 ? Math.round((part / total) * 100) : 0;

/** «1 tienda», «3 tiendas». */
export const plural = (count: number, one: string, many: string) =>
  `${count.toLocaleString('en-US')} ${count === 1 ? one : many}`;
