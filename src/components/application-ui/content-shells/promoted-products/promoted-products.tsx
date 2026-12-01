'use client';

/**
 * Productos promocionados en el arte de las campañas, del más al menos promocionado.
 * Las imágenes ya las leyó la IA y están guardadas: esta pantalla sólo filtra por fechas
 * y tienda, sin volver a leer (ni pagar) nada.
 */
import { useStoreSearch } from '@/hooks/fetching/stores/useStoreSearch';
import { promotedProductsService, type PromotedProduct } from '@/services/promotedProducts.service';
import type { Store } from '@/services/store.service';
import DownloadRoundedIcon from '@mui/icons-material/DownloadRounded';
import LocalOfferRoundedIcon from '@mui/icons-material/LocalOfferRounded';
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  LinearProgress,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useCallback, useMemo, useState } from 'react';
import PromotedProductsTable from './promoted-products-table';

const num = (n: number) => Number(n || 0).toLocaleString('es');

/** El reporte arranca en 2026 (antes no se leyó el arte); cada año nuevo aparece solo. */
const FIRST_YEAR = 2026;
const YEARS = Array.from(
  { length: new Date().getFullYear() - FIRST_YEAR + 1 },
  (_, i) => FIRST_YEAR + i
).reverse();
const yearRange = (y: number) => ({ from: `${y}-01-01`, to: `${y}-12-31` });

function toCsv(rows: PromotedProduct[], rankOf: (k: string) => number) {
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const head = [
    '#',
    'Producto',
    'Campañas',
    'Tiendas',
    'Artes distintos',
    'Mensajes enviados',
    'Primera vez',
    'Última vez',
    'Precios más usados',
    'Como salió en el arte',
  ];
  const body = rows.map((p) =>
    [
      rankOf(p.key),
      p.name,
      p.campaigns,
      p.stores,
      p.arts,
      p.sent,
      p.first?.slice(0, 10),
      p.last?.slice(0, 10),
      p.prices.join('; '),
      p.variants.join('; '),
    ]
      .map(esc)
      .join(',')
  );
  return '﻿' + [head.map(esc).join(','), ...body].join('\n');
}

export default function PromotedProducts() {
  const [from, setFrom] = useState(yearRange(YEARS[0]).from);
  const [to, setTo] = useState(yearRange(YEARS[0]).to);
  const year = YEARS.find((y) => from === yearRange(y).from && to === yearRange(y).to) ?? '';
  const pickYear = (y: number) => {
    setFrom(yearRange(y).from);
    setTo(yearRange(y).to);
  };
  const [term, setTerm] = useState('');
  const [store, setStore] = useState<Store | null>(null);
  const [q, setQ] = useState('');
  const search = useStoreSearch(term);

  const report = useQuery({
    queryKey: ['promoted-products', { from, to, storeId: store?._id || '' }],
    queryFn: () => promotedProductsService.get({ from, to, storeId: store?._id || undefined }),
    enabled: !!from && !!to,
    staleTime: 1000 * 60 * 30,
  });

  const products = report.data?.products ?? [];
  const rank = useMemo(() => new Map(products.map((p, i) => [p.key, i + 1])), [products]);
  const rankOf = useCallback((k: string) => rank.get(k) ?? 0, [rank]);
  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return needle
      ? products.filter(
          (p) =>
            p.name.toLowerCase().includes(needle) ||
            p.variants.some((v) => v.toLowerCase().includes(needle))
        )
      : products;
  }, [products, q]);

  const download = () => {
    const blob = new Blob([toCsv(rows, rankOf)], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `productos-promocionados_${store?.slug || 'todas'}_${from}_${to}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      <Stack
        direction="row"
        alignItems="center"
        flexWrap="wrap"
        gap={2}
        sx={{ mb: 2 }}
      >
        <LocalOfferRoundedIcon color="primary" />
        <Box sx={{ flex: 1, minWidth: 220 }}>
          <Typography
            variant="h5"
            fontWeight={800}
          >
            Productos promocionados
          </Typography>
          <Typography
            variant="caption"
            color="text.secondary"
          >
            Leídos del arte de las campañas completadas, del más al menos promocionado
          </Typography>
        </Box>
        <Button
          variant="outlined"
          startIcon={<DownloadRoundedIcon />}
          onClick={download}
          disabled={!rows.length}
        >
          Descargar CSV
        </Button>
      </Stack>

      <Stack
        direction={{ xs: 'column', md: 'row' }}
        gap={1.5}
        sx={{ mb: 2 }}
      >
        <TextField
          select
          size="small"
          label="Año"
          value={year}
          onChange={(e) => pickYear(Number(e.target.value))}
          sx={{ minWidth: 130 }}
          SelectProps={{
            displayEmpty: true,
            renderValue: (v) => (v ? String(v) : 'Personalizado'),
          }}
          InputLabelProps={{ shrink: true }}
        >
          {YEARS.map((y) => (
            <MenuItem
              key={y}
              value={y}
            >
              {y}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          size="small"
          type="date"
          label="Desde"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          InputLabelProps={{ shrink: true }}
        />
        <TextField
          size="small"
          type="date"
          label="Hasta"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          InputLabelProps={{ shrink: true }}
        />
        <Autocomplete
          size="small"
          sx={{ width: { xs: '100%', md: 340 } }}
          options={search.options}
          loading={search.loading}
          value={store}
          onChange={(_, v) => setStore(v)}
          inputValue={term}
          onInputChange={(_, v) => setTerm(v)}
          filterOptions={(x) => x}
          getOptionLabel={(o) => o.name || o.slug || ''}
          isOptionEqualToValue={(a, b) => a._id === b._id}
          renderInput={(params) => (
            <TextField
              {...params}
              label="Tienda (vacío = todas)"
              placeholder="Escribe 2+ letras…"
            />
          )}
        />
        <TextField
          size="small"
          label="Buscar producto"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          sx={{ flex: 1 }}
        />
      </Stack>

      {report.isError && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
        >
          No se pudo cargar el reporte.
        </Alert>
      )}
      {report.isFetching && <LinearProgress sx={{ mb: 1 }} />}

      {report.data && (
        <Paper
          variant="outlined"
          sx={{
            p: 1.5,
            mb: 2,
            borderRadius: 3,
            display: 'flex',
            gap: 3,
            flexWrap: 'wrap',
            fontSize: 13,
          }}
        >
          <span>
            <b>{num(report.data.campaigns)}</b> campañas con arte
          </span>
          <span>
            <b>{num(report.data.campaignsWithProducts)}</b> con productos
          </span>
          <span>
            <b>{num(products.length)}</b> productos distintos
          </span>
          <Typography
            component="span"
            sx={{ fontSize: 12, color: 'text.secondary', ml: 'auto' }}
          >
            No incluye campañas de solo texto.
            {report.data.coveredUntil &&
              ` Incluye campañas hasta el ${new Date(report.data.coveredUntil).toLocaleDateString(
                'es'
              )}.`}
          </Typography>
        </Paper>
      )}

      <PromotedProductsTable
        rows={rows}
        rankOf={rankOf}
      />
    </Box>
  );
}
