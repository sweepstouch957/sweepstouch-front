import { useStores } from '@/hooks/fetching/stores/useStores';
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import {
  countActiveFilters,
  filterStores,
  NO_FILTERS,
  summarizeStores,
  type StoreMapFilters,
} from './stores-map.domain';

/** Datos y filtros de la página Mapa de tiendas. La vista sólo pinta lo que sale de acá. */
export function useStoresMap() {
  const { data, isLoading, isError, refetch } = useStores();
  const [filters, setFilters] = useState<StoreMapFilters>(NO_FILTERS);
  // Cada cambio reagrupa cientos de marcadores: la lista va un paso atrás del teclado.
  const appliedFilters = useDeferredValue(filters);

  const stores = useMemo(() => filterStores(data ?? [], appliedFilters), [data, appliedFilters]);
  const summary = useMemo(() => summarizeStores(stores), [stores]);

  const changeFilters = useCallback(
    (patch: Partial<StoreMapFilters>) => setFilters((current) => ({ ...current, ...patch })),
    []
  );
  const clearFilters = useCallback(() => setFilters(NO_FILTERS), []);

  return {
    stores,
    summary,
    totalStores: data?.length ?? 0,
    filters,
    activeFilters: countActiveFilters(filters),
    changeFilters,
    clearFilters,
    isLoading,
    isError,
    retry: refetch,
  };
}
