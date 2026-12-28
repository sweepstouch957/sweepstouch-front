'use client';

import {
  EmptyBlock,
  kitButton,
  panelDivider,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { Alert, Box, Button, Skeleton, Stack, Typography, useMediaQuery, type Theme } from '@mui/material';
import RequestCards from './request-cards';
import type { RequestRowsProps } from './request-row-parts';
import RequestsTable from './requests-table';

type Props = RequestRowsProps & {
  /** Primera carga: todavía no hay filas que mostrar. */
  loading: boolean;
  isError: boolean;
  /** Qué decir cuando no hay filas (depende de si hay un filtro puesto). */
  empty: { title: string; hint: string };
  /** Página actual, contando desde 0 como el servidor. */
  page: number;
  totalPages: number;
  /** Solicitudes del filtro actual, sumando todas las páginas. */
  total: number;
  onRetry: () => void;
  onPageChange: (next: number) => void;
};

/** "Página 2 de 5" con Anterior y Siguiente escritos, sin flechas que adivinar. */
function Pager({
  page,
  totalPages,
  total,
  onPageChange,
}: Pick<Props, 'page' | 'totalPages' | 'total' | 'onPageChange'>) {
  return (
    <Box
      component="nav"
      aria-label="Páginas de solicitudes"
      sx={{
        px: 2,
        py: 1.25,
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 1,
        borderTop: (t: Theme) => `1px solid ${panelDivider(t)}`,
      }}
    >
      <Typography sx={{ flex: '1 1 160px', fontSize: 12.5, color: 'text.secondary' }}>
        Página {page + 1} de {totalPages} · {total.toLocaleString('es-US')} solicitudes
      </Typography>
      <Button
        disabled={page <= 0}
        onClick={() => onPageChange(page - 1)}
        sx={kitButton.outline}
      >
        Anterior
      </Button>
      <Button
        disabled={page >= totalPages - 1}
        onClick={() => onPageChange(page + 1)}
        sx={kitButton.outline}
      >
        Siguiente
      </Button>
    </Box>
  );
}

/** La lista de solicitudes con sus estados: cargando, error, vacía, filas y páginas. */
export default function RequestsList({
  requests,
  loading,
  isError,
  empty,
  page,
  totalPages,
  total,
  onRetry,
  onPageChange,
  onOpen,
}: Props) {
  const isWide = useMediaQuery((t: Theme) => t.breakpoints.up('md'));
  const Rows = isWide ? RequestsTable : RequestCards;

  if (loading) {
    return (
      <Stack
        gap={1}
        sx={{ p: 2 }}
        aria-busy
        aria-label="Cargando solicitudes"
      >
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton
            key={i}
            variant="rounded"
            height={64}
          />
        ))}
      </Stack>
    );
  }

  return (
    <>
      {isError && (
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
          No se pudieron cargar las solicitudes. Inténtalo de nuevo.
        </Alert>
      )}

      {requests.length > 0 && (
        <Rows
          requests={requests}
          onOpen={onOpen}
        />
      )}

      {!isError && requests.length === 0 && (
        <EmptyBlock
          title={empty.title}
          hint={empty.hint}
        />
      )}

      {totalPages > 1 && (
        <Pager
          page={page}
          totalPages={totalPages}
          total={total}
          onPageChange={onPageChange}
        />
      )}
    </>
  );
}
