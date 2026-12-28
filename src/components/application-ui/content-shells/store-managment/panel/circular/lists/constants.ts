import type {
  AdminShoppingList,
  ShoppingListStatus,
  ShoppingListSummary,
} from '@/services/shopping-lists.service';

export type ListsFilter = ShoppingListStatus | 'all';

/** Filtros de las listas, con la cifra del resumen al lado. */
export const LIST_FILTERS: ReadonlyArray<{
  value: ListsFilter;
  label: string;
  count: (s: ShoppingListSummary) => number;
}> = [
  { value: 'all', label: 'Todas', count: (s) => s.total },
  { value: 'pending', label: 'Por validar', count: (s) => s.pending },
  { value: 'validated', label: 'Validadas', count: (s) => s.validated },
  { value: 'expired', label: 'Vencidas', count: (s) => s.expired },
];

/** Una lista sin validar cuya fecha ya pasó está vencida, diga lo que diga su estado guardado. */
export const isExpired = (
  l: Pick<AdminShoppingList, 'status' | 'expiresAt'>,
  now: number = Date.now()
) => l.status !== 'validated' && !!l.expiresAt && new Date(l.expiresAt).getTime() <= now;

/** Estado como lo dice el diseño: «Por validar», «Validada» o «Vencida». */
export function listStatus(
  l: Pick<AdminShoppingList, 'status' | 'expiresAt'>,
  now: number = Date.now()
): { label: string; tone: 'warning' | 'success' | 'neutral' } {
  if (l.status === 'validated') return { label: 'Validada', tone: 'success' };
  if (l.status === 'expired' || isExpired(l, now)) return { label: 'Vencida', tone: 'neutral' };
  return { label: 'Por validar', tone: 'warning' };
}
