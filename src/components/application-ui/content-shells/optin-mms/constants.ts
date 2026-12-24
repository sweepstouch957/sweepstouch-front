import {
  PRESETS,
  type Preset,
} from '@/components/application-ui/content-shells/store-managment/panel/optin/use-store-optin';
import { TYPE_LABEL } from '@/components/application-ui/content-shells/store-managment/panel/profile/constants';
import { num } from '@/components/application-ui/content-shells/store-managment/panel/sweepstakes/constants';
import type { SortDir, SortField, StoreRow } from '@/hooks/optin/useOptinMmsReport';
import { endOfDay, endOfMonth, startOfMonth, subMonths } from 'date-fns';

/* ─── Período ─────────────────────────────────────────────────────────────── */

export type MonthPreset = Exclude<Preset, 'custom'>;

export interface Period {
  /** `custom` cuando las fechas se eligieron a mano. */
  preset: Preset;
  start: Date;
  end: Date;
}

/** Fechas de un mes: el mes en curso llega hasta hoy; los anteriores van completos. */
export function presetRange(preset: MonthPreset, now = new Date()): Pick<Period, 'start' | 'end'> {
  const monthsAgo = PRESETS.find((p) => p.value === preset)?.monthsAgo ?? 0;
  const month = subMonths(now, monthsAgo);
  return {
    start: startOfMonth(month),
    end: monthsAgo === 0 ? endOfDay(now) : endOfMonth(month),
  };
}

/* ─── Orden ───────────────────────────────────────────────────────────────── */

export interface Sort {
  field: SortField;
  dir: SortDir;
}

export const DEFAULT_SORT: Sort = { field: 'cost', dir: 'desc' };

/** Tocar la misma columna invierte el orden; una columna nueva arranca de mayor a menor. */
export const toggleSort = (current: Sort, field: SortField): Sort => ({
  field,
  dir: current.field === field && current.dir === 'desc' ? 'asc' : 'desc',
});

/** Columnas de números, en el orden en que se leen: cuántos, a cuántos les llegó y cuánto costó. */
export const NUMBER_COLUMNS: { field: SortField; label: string }[] = [
  { field: 'total', label: 'Registros' },
  { field: 'sent', label: 'Con mensaje' },
  { field: 'skipped', label: 'Sin mensaje' },
  { field: 'rate', label: '% con mensaje' },
  { field: 'cost', label: 'Costo' },
];

export const sortKey = (sort: Sort) => `${sort.field}-${sort.dir}`;

/** En el teléfono no hay encabezados de tabla que tocar: el orden se elige de esta lista. */
export const SORT_CHOICES: { label: string; sort: Sort }[] = [
  { label: 'Mayor costo', sort: { field: 'cost', dir: 'desc' } },
  { label: 'Más registros', sort: { field: 'total', dir: 'desc' } },
  { label: 'Más con mensaje', sort: { field: 'sent', dir: 'desc' } },
  { label: 'Más sin mensaje', sort: { field: 'skipped', dir: 'desc' } },
  { label: 'Nombre, de la A a la Z', sort: { field: 'name', dir: 'asc' } },
];

/* ─── Filas ───────────────────────────────────────────────────────────────── */

/** Lo que comparten la tabla y las tarjetas del teléfono. */
export interface OptinRowsProps {
  rows: StoreRow[];
  onOpenStore: (storeId: string) => void;
}

/** La sección «Captación» del panel de la tienda, donde se configura este mensaje. */
export const storeOptinHref = (storeId: string) =>
  `/admin/management/stores/edit/${storeId}?tag=opt-in`;

export const planLabel = (type?: string) => (type ? `Plan ${TYPE_LABEL[type] ?? type}` : '');

/** Sin registros no hay porcentaje que mostrar: una raya, no un 0% que parezca un dato. */
export const rateText = (row: Pick<StoreRow, 'total' | 'sentRate'>) =>
  row.total > 0 ? `${row.sentRate}%` : '—';

export const registrations = (count: number) =>
  count === 1 ? '1 registro' : `${num(count)} registros`;

export const storeCount = (count: number) => (count === 1 ? '1 tienda' : `${num(count)} tiendas`);

/** Qué decir cuando la lista queda vacía: depende de si se buscó o se filtró. */
export function emptyMessage(search: string, onlyWithData: boolean) {
  if (search.trim()) {
    return {
      title: 'Ninguna tienda coincide con esa búsqueda',
      hint: 'Revisa cómo está escrito el nombre o borra la búsqueda.',
    };
  }
  if (onlyWithData) {
    return {
      title: 'Ninguna tienda tuvo registros en estas fechas',
      hint: 'Elige otro mes o toca «Todas las tiendas» para verlas igual.',
    };
  }
  return {
    title: 'No hay tiendas activas',
    hint: 'Cuando haya una tienda activa aparecerá en esta lista.',
  };
}
