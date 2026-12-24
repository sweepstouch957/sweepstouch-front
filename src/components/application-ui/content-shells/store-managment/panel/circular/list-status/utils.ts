/** Helpers puros del estado de la lista (sin React). */
import type { CampaignImportJob, CatalogSummary } from '@/services/circular';
import { dayInNY } from '../domain/dates';
import { fmtDate } from '../shared';

export type Ruling = NonNullable<CatalogSummary['ruling']>;

/** Hoy en NY (YYYY-MM-DD): el caso típico es "el flyer dice hasta hoy y ya no sale nada". */
export const todayInNY = () => dayInNY(Date.now());

export function jobMessage(j: CampaignImportJob) {
  if (j.status === 'failed')
    return `No se pudo leer el arte de "${j.title || 'la campaña'}" (sale ${fmtDate(j.startDate)})`;
  if (j.status === 'running')
    return `Leyendo el arte de "${j.title || 'la campaña'}"… intento ${j.attempts}`;
  const at = new Date(j.runAfter as string).toLocaleTimeString('es-ES', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `"${
    j.title || 'La campaña'
  }" espera: la IA se quedó sin cuota, se reintenta sola a las ${at}`;
}

const NY = 'America/New_York';
const partsOf = (iso: string) => {
  const parts = new Intl.DateTimeFormat('es', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: NY,
  }).formatToParts(new Date(iso));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return { weekday: get('weekday'), day: get('day'), month: get('month') };
};

/** "17 al 23 de diciembre" (o "28 de diciembre al 3 de enero"), en la hora de la tienda. */
export function rangeLabel(start: string, end: string) {
  const a = partsOf(start);
  const b = partsOf(end);
  return a.month === b.month
    ? `${a.day} al ${b.day} de ${b.month}`
    : `${a.day} de ${a.month} al ${b.day} de ${b.month}`;
}

/** "jueves 24": el día en que entra lo que sigue. */
export function dayLabel(iso: string) {
  const d = partsOf(iso);
  return `${d.weekday} ${d.day}`;
}

/** Título de la tarjeta de arriba: qué pieza manda hoy y sus fechas. */
export function rulingTitle(r: Ruling | null) {
  if (!r) return 'Hoy no hay circular ni flyer';
  return `${r.kind === 'flyer' ? 'Flyer' : 'Circular'} del ${rangeLabel(r.startDate, r.endDate)}`;
}
