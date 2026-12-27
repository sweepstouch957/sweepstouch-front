import type { ActiveStoreStatusRow } from '@/services/sweepstakes.service';

/** Un sorteo del tablero (el service lo entrega sin tipar). */
export type SweepstakeRow = {
  id: string;
  name: string;
  status?: string;
  startDate?: string;
  endDate?: string;
  totalParticipants: number;
  totalNewUsers: number;
  /** Las 5 tiendas con más participantes. */
  topStores: { storeId: string; storeName: string; participants: number; newUsers: number }[];
  /** Tiendas del sorteo que no tienen enlace para registrarse. */
  storesLackingOptin: number;
};

export type StatusFilter = 'all' | 'in progress';

/**
 * Sólo los estados que el servidor reconoce hoy con los valores que esta página manda:
 * «active» y «finished» no existen en la base y devolvían siempre una lista vacía.
 */
export const STATUS_CHOICES: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'Todos los sorteos' },
  { value: 'in progress', label: 'Sólo los que están en curso' },
];

type StoreStatus = ActiveStoreStatusRow['status'];

const STORE_PROBLEM: Partial<
  Record<StoreStatus, { label: string; tone: 'error' | 'warning' | 'neutral' }>
> = {
  offline: { label: 'Más de un día sin registros', tone: 'error' },
  no_data_today: { label: 'Hoy no ha registrado a nadie', tone: 'warning' },
};

export const storeProblem = (status: StoreStatus) =>
  STORE_PROBLEM[status] ?? { label: 'Menos registros que lo normal', tone: 'neutral' as const };

/** «Hace 5 horas». Una tienda que nunca registró llega sin horas (Infinity viaja como null). */
export function lastActivityText(hours?: number | null) {
  if (hours == null || !Number.isFinite(hours)) return 'Nunca';
  if (hours >= 24) {
    const days = Math.round(hours / 24);
    return `Hace ${days} ${days === 1 ? 'día' : 'días'}`;
  }
  const rounded = Math.round(hours);
  if (rounded < 1) return 'Hace menos de una hora';
  return `Hace ${rounded} ${rounded === 1 ? 'hora' : 'horas'}`;
}
