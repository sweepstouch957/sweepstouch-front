import { useBrands } from '@/hooks/fetching/brands/useBrands';
import type { Brand } from '@/services/brand.service';
import { textHas } from '@/utils/text';
import { useMemo, useState } from 'react';

export type StatusFilter = 'all' | 'active' | 'inactive';

const STATUS_LABEL: Record<StatusFilter, string> = {
  all: 'Todas',
  active: 'Activas',
  inactive: 'Inactivas',
};

export const STATUS_OPTIONS = (Object.keys(STATUS_LABEL) as StatusFilter[]).map((value) => ({
  value,
  label: STATUS_LABEL[value],
}));

/** Una marca sin el dato cuenta como activa. */
export const isBrandActive = (brand: Brand) => brand.active !== false;

const sumBy = (brands: Brand[], pick: (brand: Brand) => number | undefined) =>
  brands.reduce((total, brand) => total + (pick(brand) ?? 0), 0);

/**
 * Todo lo que necesita la pantalla de Marcas: la lista del servidor, sus números y el
 * estado de la búsqueda, el filtro y las páginas. Las marcas llegan todas juntas, así que
 * se filtra y se pagina acá, sin volver a consultar.
 */
export function useBrandList() {
  const { data, isLoading, isError, refetch } = useBrands();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const brands = useMemo<Brand[]>(() => (Array.isArray(data) ? data : data?.data || []), [data]);

  const stats = useMemo(() => {
    const active = brands.filter(isBrandActive).length;
    return {
      total: brands.length,
      active,
      inactive: brands.length - active,
      storesActive: sumBy(brands, (b) => b.storesActive),
      storesTotal: sumBy(brands, (b) => b.storesTotal),
    };
  }, [brands]);

  const filtered = useMemo(() => {
    const query = search.trim();
    return brands.filter(
      (b) =>
        (status === 'all' || isBrandActive(b) === (status === 'active')) &&
        (!query || textHas(b.name, query) || textHas(b.slug, query))
    );
  }, [brands, search, status]);

  // Al guardar una marca el filtro puede quedar con menos páginas que la que se estaba viendo.
  const lastPage = Math.max(0, Math.ceil(filtered.length / rowsPerPage) - 1);
  const currentPage = Math.min(page, lastPage);
  const rows = filtered.slice(currentPage * rowsPerPage, (currentPage + 1) * rowsPerPage);

  /** Cambiar la búsqueda, el filtro o el tamaño de página vuelve a la primera página. */
  const fromFirstPage =
    <T>(set: (value: T) => void) =>
    (value: T) => {
      set(value);
      setPage(0);
    };

  return {
    isLoading,
    /** No hay nada que mostrar porque la consulta falló. */
    failed: isError && brands.length === 0,
    retry: () => void refetch(),
    stats,
    rows,
    /** Cuántas marcas pasan la búsqueda y el filtro (todas las páginas). */
    total: filtered.length,
    search,
    status,
    page: currentPage,
    rowsPerPage,
    setSearch: fromFirstPage<string>(setSearch),
    setStatus: fromFirstPage<StatusFilter>(setStatus),
    setRowsPerPage: fromFirstPage<number>(setRowsPerPage),
    setPage,
    // xlsx-js-style pesa ~300 KB: se baja recién al apretar el botón.
    exportExcel: async () =>
      (await import('./exportBrandsExcel')).exportBrandsExcel(filtered, STATUS_LABEL[status]),
  };
}

export type BrandList = ReturnType<typeof useBrandList>;
