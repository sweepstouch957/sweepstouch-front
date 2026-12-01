'use client';

/**
 * Pestaña Productos: el ranking completo con buscador. Presentacional.
 * Son miles de filas: se pagina, y el filtro corre con prioridad baja (useDeferredValue) para
 * que escribir en el buscador no se trabe.
 */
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
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { memo, useDeferredValue, useMemo, useState } from 'react';
import { num } from './constants';

const day = (d: string) => (d ? d.slice(0, 10) : '—');

const ProductRow = memo(function ProductRow({
  product,
  rank,
}: {
  product: PromotedProduct;
  rank: number;
}) {
  const { name, variants, campaigns, stores, arts, sent, first, last, prices } = product;
  return (
    <TableRow hover>
      <TableCell sx={{ color: 'text.secondary', fontWeight: 700 }}>{rank}</TableCell>
      <TableCell>
        <Tooltip
          title={variants.length > 1 ? `Como salió en el arte: ${variants.join(' · ')}` : ''}
        >
          <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{name}</Typography>
        </Tooltip>
      </TableCell>
      <TableCell
        align="right"
        sx={{ fontWeight: 700 }}
      >
        {num(campaigns)}
      </TableCell>
      <TableCell align="right">{num(stores)}</TableCell>
      <TableCell align="right">{num(arts)}</TableCell>
      <TableCell align="right">{num(sent)}</TableCell>
      <TableCell sx={{ whiteSpace: 'nowrap', fontSize: 12 }}>
        {day(first)} → {day(last)}
      </TableCell>
      <TableCell>
        {prices.map((price) => (
          <Chip
            key={price}
            label={price}
            size="small"
            variant="outlined"
            sx={{ mr: 0.5, mb: 0.25, fontSize: 11 }}
          />
        ))}
      </TableCell>
    </TableRow>
  );
});

function PromotedProductsTable({
  products,
  loading,
}: {
  products: PromotedProduct[];
  loading: boolean;
}) {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(0);
  const [perPage, setPerPage] = useState(50);
  const needle = useDeferredValue(q.trim().toLowerCase());

  const rank = useMemo(() => new Map(products.map((p, i) => [p.key, i + 1])), [products]);
  const rows = useMemo(
    () =>
      needle
        ? products.filter(
            (p) =>
              p.name.toLowerCase().includes(needle) ||
              p.variants.some((v) => v.toLowerCase().includes(needle))
          )
        : products,
    [products, needle]
  );
  // Si el filtro deja menos páginas, se muestra la última que existe (sin tocar el estado).
  const safePage = Math.min(page, Math.max(0, Math.ceil(rows.length / perPage) - 1));
  const visible = useMemo(
    () => rows.slice(safePage * perPage, safePage * perPage + perPage),
    [rows, safePage, perPage]
  );

  return (
    <>
      <TextField
        size="small"
        label="Buscar producto"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setPage(0);
        }}
        sx={{ mb: 1.5, width: { xs: '100%', sm: 360 } }}
      />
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
                <ProductRow
                  key={p.key}
                  product={p}
                  rank={rank.get(p.key) ?? 0}
                />
              ))}
              {!visible.length && (
                <TableRow>
                  <TableCell
                    colSpan={8}
                    align="center"
                    sx={{ py: 6, color: 'text.secondary' }}
                  >
                    {loading ? 'Cargando productos…' : 'Sin productos para este filtro.'}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
        <TablePagination
          component="div"
          count={rows.length}
          page={safePage}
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
    </>
  );
}

export default memo(PromotedProductsTable);
