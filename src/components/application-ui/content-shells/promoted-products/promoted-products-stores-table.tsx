'use client';

/**
 * Pestaña Tiendas: tienda por tienda, cuántas campañas con productos mandó, cuántos productos
 * distintos promocionó y su top 3. Al tocar una tienda se filtra todo el reporte por ella.
 * Presentacional.
 */
import type { PromotedStore } from '@/services/promotedProducts.service';
import {
  Chip,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { memo, useMemo, useState } from 'react';
import { num } from './constants';

function PromotedProductsStoresTable({
  rows,
  onPickStore,
}: {
  rows: PromotedStore[];
  onPickStore: (store: PromotedStore) => void;
}) {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(0);
  const [perPage, setPerPage] = useState(25);
  const rank = useMemo(() => new Map(rows.map((s, i) => [s.id, i + 1])), [rows]);
  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return needle ? rows.filter((s) => s.name.toLowerCase().includes(needle)) : rows;
  }, [rows, q]);
  const visible = filtered.slice(page * perPage, page * perPage + perPage);

  return (
    <Paper
      variant="outlined"
      sx={{ borderRadius: 3, overflow: 'hidden' }}
    >
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        alignItems={{ sm: 'center' }}
        gap={1.5}
        sx={{ p: 2 }}
      >
        <Typography sx={{ flex: 1, fontSize: 13, color: 'text.secondary' }}>
          {num(rows.length)} tiendas promocionaron productos. Toca una para ver su reporte.
        </Typography>
        <TextField
          size="small"
          label="Buscar tienda"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(0);
          }}
          sx={{ width: { xs: '100%', sm: 300 } }}
        />
      </Stack>
      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell width={56}>#</TableCell>
              <TableCell>Tienda</TableCell>
              <TableCell align="right">Campañas</TableCell>
              <TableCell align="right">Productos distintos</TableCell>
              <TableCell align="right">Mensajes enviados</TableCell>
              <TableCell>Lo que más promociona</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {visible.map((s) => (
              <TableRow
                key={s.id}
                hover
                onClick={() => onPickStore(s)}
                sx={{ cursor: 'pointer' }}
              >
                <TableCell sx={{ color: 'text.secondary', fontWeight: 700 }}>
                  {rank.get(s.id)}
                </TableCell>
                <TableCell>
                  <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{s.name}</Typography>
                </TableCell>
                <TableCell
                  align="right"
                  sx={{ fontWeight: 700 }}
                >
                  {num(s.campaigns)}
                </TableCell>
                <TableCell align="right">{num(s.products)}</TableCell>
                <TableCell align="right">{num(s.sent)}</TableCell>
                <TableCell>
                  {s.top.map((t) => (
                    <Chip
                      key={t.name}
                      size="small"
                      variant="outlined"
                      label={`${t.name} · ${num(t.campaigns)}`}
                      sx={{ mr: 0.5, mb: 0.25, fontSize: 11 }}
                    />
                  ))}
                </TableCell>
              </TableRow>
            ))}
            {!visible.length && (
              <TableRow>
                <TableCell
                  colSpan={6}
                  align="center"
                  sx={{ py: 6, color: 'text.secondary' }}
                >
                  Sin tiendas para este filtro.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
      <TablePagination
        component="div"
        count={filtered.length}
        page={page}
        onPageChange={(_, p) => setPage(p)}
        rowsPerPage={perPage}
        onRowsPerPageChange={(e) => {
          setPerPage(Number(e.target.value));
          setPage(0);
        }}
        rowsPerPageOptions={[25, 50, 100]}
        labelRowsPerPage="Filas"
      />
    </Paper>
  );
}

export default memo(PromotedProductsStoresTable);
