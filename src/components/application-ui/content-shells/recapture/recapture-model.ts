import type {
  RecaptureCampaign,
  RecaptureNeighbor,
  RecaptureRow,
} from '@/services/recapture.service';
import { textHas } from '@/utils/text';

export type RecaptureTab = 'nearby' | 'map' | 'campaigns';

export const num = (n: number) => Number(n || 0).toLocaleString('es-US');

/** El servidor mide en kilómetros; en pantalla se habla en millas. */
export const MI_KM = 1.609344;
export const RADII_MI = [5, 10, 25, 50];
export const DEFAULT_RADIUS_MI = 10;
export const milesToKm = (miles: number) => Math.round(miles * MI_KM);

/** Qué tan cerca queda la tienda activa, en palabras. */
export function nearness(neighbor: RecaptureNeighbor) {
  if (neighbor.distanceKm !== null) {
    const miles = `A ${(neighbor.distanceKm / MI_KM).toFixed(1)} millas`;
    return neighbor.match === 'zip' ? `${miles} · mismo código postal` : miles;
  }
  return neighbor.match === 'zip' ? 'Mismo código postal' : 'Misma zona postal (aproximado)';
}

export const CAMPAIGN_STATUS: Record<
  RecaptureCampaign['status'],
  { label: string; tone: 'neutral' | 'success' | 'warning' | 'error' | 'info' }
> = {
  draft: { label: 'Borrador', tone: 'neutral' },
  scheduled: { label: 'Agendada', tone: 'info' },
  active: { label: 'Enviando', tone: 'warning' },
  completed: { label: 'Enviada', tone: 'success' },
  cancelled: { label: 'Cancelada', tone: 'error' },
};

/** Una tienda inactiva se encuentra por nombre o por código postal. */
export const matchesStore = (row: RecaptureRow, search: string) =>
  !search || textHas(row.store.name, search) || (row.store.zipCode || '').includes(search);

/** La tienda elegida; si no hay, la más grande que sí tiene a dónde mandar a su gente. */
export const pickStore = (rows: RecaptureRow[], id: string | null) =>
  rows.find((row) => row.store.id === id) ??
  rows.find((row) => row.nearby.length > 0) ??
  rows[0] ??
  null;

/** La tienda activa elegida; si no hay, la primera a la que todavía se le puede invitar gente. */
export const pickNeighbor = (nearby: RecaptureNeighbor[], id: string | null) =>
  nearby.find((neighbor) => neighbor.id === id) ??
  nearby.find((neighbor) => neighbor.recoverable > 0) ??
  nearby[0] ??
  null;

export const numbersOf = (n: number) => (n === 1 ? '1 número' : `${num(n)} números`);
