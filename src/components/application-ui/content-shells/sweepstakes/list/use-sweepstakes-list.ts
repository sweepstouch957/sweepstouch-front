import {
  usePaginatedSweepstakes,
  type PaginatedSweepstakesFilters,
} from '@/hooks/fetching/sweepstakes/useSweepstakes';
import { useDebouncedValue } from '@/hooks/useDebounceValue';
import { useState } from 'react';
import { DEFAULT_FILTERS, toQuery, type ListFilters } from './list-model';

const PAGE_SIZE = 15;

/** Filtros, página y resultados del listado. Cambiar un filtro vuelve a la página 1. */
export function useSweepstakesList() {
  const [filters, setFilters] = useState<ListFilters>(DEFAULT_FILTERS);
  const [page, setPage] = useState(1);
  // Sin la espera se dispara una consulta al servidor por cada tecla.
  const search = useDebouncedValue(filters.search, 350);
  const query = usePaginatedSweepstakes(toQuery({ ...filters, search }, page, PAGE_SIZE));
  const total = query.data?.total ?? 0;

  return {
    filters,
    change: (next: Partial<ListFilters>) => {
      setFilters((f) => ({ ...f, ...next }));
      setPage(1);
    },
    page,
    pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    setPage,
    rows: query.data?.data ?? [],
    total,
    loading: query.isPending,
    updating: query.isFetching && !query.isPending,
    failed: query.isError,
    retry: () => void query.refetch(),
  };
}

/** Cuántos hay con ese filtro: se pide una sola fila y se lee el total. */
function useCount(filters: PaginatedSweepstakesFilters) {
  return usePaginatedSweepstakes({ ...filters, page: 1, limit: 1 }).data?.total;
}

export function useSweepstakeCounts() {
  const week = toQuery({ ...DEFAULT_FILTERS, end: 'week' }, 1, 1);
  return {
    active: useCount({ status: 'in progress' }),
    ending: useCount({ status: 'in progress', endFrom: week.endFrom, endTo: week.endTo }),
    completed: useCount({ status: 'completed' }),
  };
}
