'use client';

import {
  EmptyBlock,
  panelDivider,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import {
  alertSx,
  tableSx,
} from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import {
  Alert,
  Box,
  Button,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  useMediaQuery,
  type Theme,
} from '@mui/material';
import type { ReactNode } from 'react';

export type Column<T> = {
  label: string;
  render: (row: T) => ReactNode;
  numeric?: boolean;
};

type Props<T> = {
  rows: T[];
  rowKey: (row: T) => string;
  /** La primera columna es el título de la fila (y de la tarjeta en el teléfono). */
  columns: Column<T>[];
  loading?: boolean;
  empty: { title: string; hint: string };
};

function DataTable<T>({ rows, rowKey, columns }: Props<T>) {
  return (
    <TableContainer>
      <Table sx={{ ...tableSx, '& .MuiTableCell-root': { px: 1.75 } }}>
        <TableHead>
          <TableRow>
            {columns.map((column) => (
              <TableCell
                key={column.label}
                scope="col"
                className={column.numeric ? 'num' : undefined}
              >
                {column.label}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row) => (
            <TableRow
              key={rowKey(row)}
              hover
            >
              {columns.map((column, i) => (
                <TableCell
                  key={column.label}
                  {...(i === 0 ? { component: 'th', scope: 'row' } : {})}
                  className={column.numeric ? 'num' : undefined}
                >
                  {column.render(row)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

function DataCards<T>({ rows, rowKey, columns: [title, ...rest] }: Props<T>) {
  return (
    <Box
      component="ul"
      sx={{ listStyle: 'none', m: 0, p: 0 }}
    >
      {rows.map((row) => (
        <Box
          component="li"
          key={rowKey(row)}
          sx={{
            px: 2,
            py: 1.5,
            borderBottom: (t: Theme) => `1px solid ${panelDivider(t)}`,
            '&:last-of-type': { borderBottom: 0 },
          }}
        >
          <Box sx={{ fontSize: 14, fontWeight: 700, overflowWrap: 'anywhere' }}>
            {title.render(row)}
          </Box>
          <Box
            component="dl"
            sx={{ m: 0, mt: 0.75, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}
          >
            {rest.map((column) => (
              <Box
                key={column.label}
                sx={{ minWidth: 0 }}
              >
                <Box
                  component="dt"
                  sx={{ fontSize: 12, color: 'text.secondary' }}
                >
                  {column.label}
                </Box>
                <Box
                  component="dd"
                  sx={{ m: 0, fontSize: 13, fontWeight: 600, overflowWrap: 'anywhere' }}
                >
                  {column.render(row)}
                </Box>
              </Box>
            ))}
          </Box>
        </Box>
      ))}
    </Box>
  );
}

/** Lista que es tabla en pantallas anchas y tarjetas en el teléfono, con carga y vacío. */
export function DataList<T>(props: Props<T>) {
  const isWide = useMediaQuery((t: Theme) => t.breakpoints.up('md'));

  if (props.loading) {
    return (
      <Stack
        gap={1}
        sx={{ p: 2 }}
        aria-busy
        aria-label="Cargando la lista"
      >
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton
            key={i}
            variant="rounded"
            height={44}
          />
        ))}
      </Stack>
    );
  }
  if (props.rows.length === 0) return <EmptyBlock {...props.empty} />;
  return isWide ? <DataTable {...props} /> : <DataCards {...props} />;
}

/** Botón ancho al pie de una lista: trae las filas que faltan. */
export function MoreButton({ hidden, onClick }: { hidden: number; onClick: () => void }) {
  if (hidden <= 0) return null;
  return (
    <Button
      fullWidth
      onClick={onClick}
      sx={{
        borderRadius: 0,
        borderTop: (t: Theme) => `1px solid ${panelDivider(t)}`,
        minHeight: 44,
        fontSize: 13,
        fontWeight: 700,
        textTransform: 'none',
      }}
    >
      Ver más (faltan {hidden.toLocaleString('en-US')})
    </Button>
  );
}

export function LoadError({ what, onRetry }: { what: string; onRetry: () => void }) {
  return (
    <Alert
      severity="error"
      sx={alertSx}
      action={
        <Button
          color="inherit"
          size="small"
          onClick={onRetry}
          sx={{ textTransform: 'none' }}
        >
          Reintentar
        </Button>
      }
    >
      No se pudieron cargar {what}. Revisa tu conexión y vuelve a intentarlo.
    </Alert>
  );
}

/** Nombre de la tienda y, debajo, su plan. */
export function StoreName({ name, plan }: { name?: string; plan?: string }) {
  return (
    <>
      {name || 'Tienda sin nombre'}
      {plan && (
        <Typography
          component="span"
          sx={{ display: 'block', fontSize: 12, fontWeight: 400, color: 'text.secondary' }}
        >
          {plan}
        </Typography>
      )}
    </>
  );
}
