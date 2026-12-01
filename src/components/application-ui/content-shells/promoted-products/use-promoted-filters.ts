import { useDebouncedValue } from '@/hooks/useDebounceValue';
import type { PromotedProductsParams, PromotedStore } from '@/services/promotedProducts.service';
import type { Store } from '@/services/store.service';
import { useCallback, useMemo, useState } from 'react';

/** El reporte arranca en 2026 (antes no se leyó el arte); cada año nuevo aparece solo. */
const FIRST_YEAR = 2026;
export const YEARS = Array.from(
  { length: new Date().getFullYear() - FIRST_YEAR + 1 },
  (_, i) => FIRST_YEAR + i
).reverse();

const yearRange = (y: number) => ({ from: `${y}-01-01`, to: `${y}-12-31` });
const isDay = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d);

/**
 * Filtros del reporte: rango de fechas (por año o a mano) y tienda.
 * `params` es lo que se le pide al backend: cambia sólo cuando el rango es válido y el usuario
 * dejó de escribir la fecha, así no se dispara una consulta por cada tecla.
 */
export function usePromotedFilters() {
  const [range, setRange] = useState(() => yearRange(YEARS[0]));
  const [store, setStore] = useState<Store | null>(null);
  const applied = useDebouncedValue(range, 500);

  const { from, to } = range;
  const year: number | '' =
    YEARS.find((y) => from === yearRange(y).from && to === yearRange(y).to) ?? '';

  const setFrom = useCallback((value: string) => setRange((r) => ({ ...r, from: value })), []);
  const setTo = useCallback((value: string) => setRange((r) => ({ ...r, to: value })), []);
  const pickRange = useCallback((f: string, t: string) => setRange({ from: f, to: t }), []);
  const pickYear = useCallback((y: number) => setRange(yearRange(y)), []);
  const pickStore = useCallback(
    (s: PromotedStore) => setStore({ _id: s.id, name: s.name } as Store),
    []
  );

  const storeId = store?._id;
  const params = useMemo<PromotedProductsParams>(() => {
    const valid = isDay(applied.from) && isDay(applied.to) && applied.from <= applied.to;
    return { from: valid ? applied.from : '', to: valid ? applied.to : '', storeId };
  }, [applied.from, applied.to, storeId]);

  return {
    from,
    to,
    year,
    store,
    params,
    setFrom,
    setTo,
    setStore,
    pickRange,
    pickYear,
    pickStore,
  };
}
