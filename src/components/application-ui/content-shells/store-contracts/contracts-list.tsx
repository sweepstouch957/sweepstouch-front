'use client';

import {
  EmptyBlock,
  kitButton,
  panelDivider,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { Alert, Box, Button, Skeleton, Stack, Typography, useMediaQuery, type Theme } from '@mui/material';
import ContractCards from './contract-cards';
import type { ContractRowsProps } from './contract-row-controls';
import ContractsTable from './contracts-table';

type Props = ContractRowsProps & {
  /** Primera carga: todavía no hay filas que mostrar. */
  loading: boolean;
  isError: boolean;
  /** Qué decir cuando no hay filas (depende de si se buscó o se filtró). */
  empty: { title: string; hint: string };
  page: number;
  totalPages: number;
  /** Contratos de la búsqueda o filtro actual, sumando todas las páginas. */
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
      aria-label="Páginas de contratos"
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
        Página {page} de {totalPages} · {total.toLocaleString('es-US')} contratos
      </Typography>
      <Button
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        sx={kitButton.outline}
      >
        Anterior
      </Button>
      <Button
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        sx={kitButton.outline}
      >
        Siguiente
      </Button>
    </Box>
  );
}

/** La lista de contratos con sus estados: cargando, error, vacía, filas y páginas. */
export default function ContractsList({
  contracts,
  loading,
  isError,
  empty,
  page,
  totalPages,
  total,
  onRetry,
  onPageChange,
  ...rowHandlers
}: Props) {
  const isWide = useMediaQuery((t: Theme) => t.breakpoints.up('md'));
  const Rows = isWide ? ContractsTable : ContractCards;

  if (loading) {
    return (
      <Stack
        gap={1}
        sx={{ p: 2 }}
        aria-busy
        aria-label="Cargando contratos"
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
          No se pudieron cargar los contratos. Inténtalo de nuevo.
        </Alert>
      )}

      {contracts.length > 0 && (
        <Rows
          contracts={contracts}
          {...rowHandlers}
        />
      )}

      {!isError && contracts.length === 0 && (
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
