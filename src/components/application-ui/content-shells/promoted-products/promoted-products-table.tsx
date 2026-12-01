'use client';

import type { PromotedProduct } from '@/services/promotedProducts.service';
import {
  Chip,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Tooltip,
  Typography,
} from '@mui/material';
import { memo, useState } from 'react';

const num = (n: number) => Number(n || 0).toLocaleString('es');
const day = (d: string) => (d ? new Date(d).toISOString().slice(0, 10) : '—');

/** Presentacional: recibe las filas ya filtradas (el ranking viene ordenado del backend). */
function PromotedProductsTable({
  rows,
  rankOf,
}: {
  rows: PromotedProduct[];
  rankOf: (key: string) => number;
}) {
  const [page, setPage] = useState(0);
  const [perPage, setPerPage] = useState(50);
  const visible = rows.slice(page * perPage, page * perPage + perPage);
  if (page > 0 && visible.length === 0) setPage(0);

  return (
    <Paper
      variant="outlined"
      sx={{ borderRadius: 3, overflow: 'hidden' }}
    >
      <TableContainer>
        <Table
          size="small"
          stickyHeader
        >
          <TableHead>
            <TableRow>
              <TableCell width={56}>#</TableCell>
              <TableCell>Producto</TableCell>
              <TableCell align="right">Campañas</TableCell>
              <TableCell align="right">Tiendas</TableCell>
              <TableCell align="right">Artes</TableCell>
              <TableCell align="right">Mensajes enviados</TableCell>
              <TableCell>Primera / última vez</TableCell>
              <TableCell>Precios más usados</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {visible.map((p) => (
              <TableRow
                key={p.key}
                hover
              >
                <TableCell sx={{ color: 'text.secondary', fontWeight: 700 }}>
                  {rankOf(p.key)}
                </TableCell>
                <TableCell>
                  <Tooltip
                    title={
                      p.variants.length > 1
                        ? `Como salió en el arte: ${p.variants.join(' · ')}`
                        : ''
                    }
                  >
                    <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{p.name}</Typography>
                  </Tooltip>
                </TableCell>
                <TableCell
                  align="right"
                  sx={{ fontWeight: 700 }}
                >
                  {num(p.campaigns)}
                </TableCell>
                <TableCell align="right">{num(p.stores)}</TableCell>
                <TableCell align="right">{num(p.arts)}</TableCell>
                <TableCell align="right">{num(p.sent)}</TableCell>
                <TableCell sx={{ whiteSpace: 'nowrap', fontSize: 12 }}>
                  {day(p.first)} → {day(p.last)}
                </TableCell>
                <TableCell>
                  {p.prices.map((pr) => (
                    <Chip
                      key={pr}
                      label={pr}
                      size="small"
                      variant="outlined"
                      sx={{ mr: 0.5, mb: 0.25, fontSize: 11 }}
                    />
                  ))}
                </TableCell>
              </TableRow>
            ))}
            {!visible.length && (
              <TableRow>
                <TableCell
                  colSpan={8}
                  align="center"
                  sx={{ py: 6, color: 'text.secondary' }}
                >
                  Sin productos para este filtro.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
      <TablePagination
        component="div"
        count={rows.length}
        page={page}
        onPageChange={(_, p) => setPage(p)}
        rowsPerPage={perPage}
        onRowsPerPageChange={(e) => {
          setPerPage(Number(e.target.value));
          setPage(0);
        }}
        rowsPerPageOptions={[25, 50, 100, 250]}
        labelRowsPerPage="Filas"
      />
    </Paper>
  );
}

export default memo(PromotedProductsTable);
