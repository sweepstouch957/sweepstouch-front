'use client';

import {
  ShowMoreButton,
  useShowMore,
} from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import { EmptyBlock } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { Alert, Button, Skeleton, Stack, useMediaQuery, type Theme } from '@mui/material';
import { SaleCards } from './sale-cards';
import type { SaleRowsProps } from './sale-row-controls';
import { SalesTable } from './sales-table';

type Props = SaleRowsProps & {
  /** Primera carga: todavía no hay filas que mostrar. */
  loading: boolean;
  isError: boolean;
  /** La tienda no tiene ninguna venta secreta (no es que el filtro las esconda). */
  storeHasNone: boolean;
  onRetry: () => void;
};

/** La lista de ventas secretas con sus estados: cargando, error, vacía y filas. */
export function SalesList({ sales, loading, isError, storeHasNone, onRetry, ...rowHandlers }: Props) {
  const isWide = useMediaQuery((t: Theme) => t.breakpoints.up('md'));
  const Rows = isWide ? SalesTable : SaleCards;
  const { visible, hidden, showMore } = useShowMore(sales);

  if (loading) {
    return (
      <Stack
        gap={1}
        sx={{ p: 2 }}
        aria-busy
        aria-label="Cargando ventas secretas"
      >
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton
            key={i}
            variant="rounded"
            height={60}
          />
        ))}
      </Stack>
    );
  }

  if (isError) {
    return (
      <Alert
        severity="error"
        sx={{ m: 2, fontSize: 13 }}
        action={
          <Button
            color="inherit"
            size="small"
            onClick={onRetry}
          >
            Reintentar
          </Button>
        }
      >
        No se pudieron cargar las ventas secretas. Inténtalo de nuevo.
      </Alert>
    );
  }

  if (sales.length === 0) {
    return storeHasNone ? (
      <EmptyBlock
        title="Esta tienda todavía no tiene ventas secretas"
        hint="Sube el volante de esta semana con «Nueva venta secreta». Cuando venza subes otro y el mismo código QR sigue sirviendo."
      />
    ) : (
      <EmptyBlock
        title="Ninguna venta secreta coincide"
        hint="Cambia la búsqueda o elige «Todas»."
      />
    );
  }

  return (
    <>
      <Rows
        sales={visible}
        {...rowHandlers}
      />
      <ShowMoreButton
        hidden={hidden}
        onClick={showMore}
      />
    </>
  );
}
