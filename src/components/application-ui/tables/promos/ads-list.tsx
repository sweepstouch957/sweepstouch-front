'use client';

import { EmptyBlock } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import DataState from '@/components/base/data-state';
import { Skeleton, Stack, useMediaQuery, type Theme } from '@mui/material';
import { AdCards } from './ad-cards';
import type { AdRowsProps } from './ad-row-parts';
import { AdsPager } from './ads-pager';
import { AdsTable } from './ads-table';

type Props = AdRowsProps & {
  /** Primera carga: todavía no hay filas que mostrar. */
  loading: boolean;
  isError: boolean;
  /** Hay filtros puestos: una lista vacía es "nada coincide", no "aún no hay anuncios". */
  hasFilters: boolean;
  page: number;
  limit: number;
  total: number;
  onRetry: () => void;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
};

/** La lista de anuncios con sus estados: cargando, error, vacía, filas y páginas. */
export function AdsList({
  promos,
  loading,
  isError,
  hasFilters,
  page,
  limit,
  total,
  onRetry,
  onPageChange,
  onLimitChange,
  ...rowHandlers
}: Props) {
  // Debajo de md la tabla no se lee: se cambia por tarjetas.
  const isWide = useMediaQuery((t: Theme) => t.breakpoints.up('md'));
  const Rows = isWide ? AdsTable : AdCards;

  if (loading) {
    return (
      <Stack
        gap={1}
        sx={{ p: 2 }}
        aria-busy
        aria-label="Cargando anuncios"
      >
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton
            key={i}
            variant="rounded"
            height={52}
          />
        ))}
      </Stack>
    );
  }

  if (isError) {
    return (
      <DataState
        error
        onRetry={onRetry}
      >
        {null}
      </DataState>
    );
  }

  return (
    <>
      {promos.length > 0 ? (
        <Rows
          promos={promos}
          {...rowHandlers}
        />
      ) : hasFilters ? (
        <EmptyBlock
          title="Ningún anuncio coincide"
          hint="Cambia la búsqueda o usa «Quitar filtros»."
        />
      ) : (
        <EmptyBlock
          title="Todavía no hay anuncios"
          hint="Crea el primero con «Nuevo anuncio»."
        />
      )}

      <AdsPager
        page={page}
        limit={limit}
        total={total}
        onPageChange={onPageChange}
        onLimitChange={onLimitChange}
      />
    </>
  );
}
