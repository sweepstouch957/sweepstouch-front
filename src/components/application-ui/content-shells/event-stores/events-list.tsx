'use client';

import {
  ShowMoreButton,
  useShowMore,
} from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import {
  EmptyBlock,
  kitButton,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { routes } from '@/router/routes';
import { Alert, Box, Button, Skeleton, Stack, useMediaQuery, type Theme } from '@mui/material';
import NextLink from 'next/link';
import EventCards from './event-cards';
import type { EventRowsProps } from './event-row-parts';
import EventsTable from './events-table';

type Props = EventRowsProps & {
  loading: boolean;
  isError: boolean;
  onRetry: () => void;
};

/** La lista de eventos con sus estados: cargando, error, vacía y filas. */
export default function EventsList({ rows, loading, isError, onRetry, ...rowHandlers }: Props) {
  const isWide = useMediaQuery((t: Theme) => t.breakpoints.up('lg'));
  const Rows = isWide ? EventsTable : EventCards;
  const { visible, hidden, showMore } = useShowMore(rows);

  if (loading) {
    return (
      <Stack
        gap={1}
        sx={{ p: 2 }}
        aria-busy
        aria-label="Cargando eventos"
      >
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton
            key={i}
            variant="rounded"
            height={64}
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
        No se pudieron cargar los eventos. Inténtalo de nuevo.
      </Alert>
    );
  }

  if (rows.length === 0) {
    return (
      <Box sx={{ pb: 3, textAlign: 'center' }}>
        <EmptyBlock
          title="Todavía no hay eventos"
          hint="Crea un sorteo y elige que el registro sea de evento. La tienda aparece aquí sola."
        />
        <Button
          component={NextLink}
          href={routes.admin.management.events.create}
          sx={kitButton.outline}
        >
          Crear sorteo de evento
        </Button>
      </Box>
    );
  }

  return (
    <>
      <Rows
        rows={visible}
        {...rowHandlers}
      />
      <ShowMoreButton
        hidden={hidden}
        onClick={showMore}
      />
    </>
  );
}
