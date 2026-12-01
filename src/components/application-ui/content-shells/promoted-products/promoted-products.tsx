'use client';

/**
 * Productos promocionados en el arte de las campañas: resumen con gráficas, calendario con
 * fechas especiales, tienda por tienda y la tabla completa de productos.
 * Las imágenes ya las leyó la IA y están guardadas: esta pantalla sólo filtra por fechas y
 * tienda, sin volver a leer (ni pagar) nada. Shell: único que conoce React Query.
 */
import { useStoreSearch } from '@/hooks/fetching/stores/useStoreSearch';
import { promotedProductsService, type PromotedStore } from '@/services/promotedProducts.service';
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
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useCallback, useMemo, useState } from 'react';
import { downloadCsv } from './constants';
import PromotedProductsCalendar from './promoted-products-calendar';
import PromotedProductsCharts from './promoted-products-charts';
import PromotedProductsStoresTable from './promoted-products-stores-table';
import PromotedProductsTable from './promoted-products-table';

/** El reporte arranca en 2026 (antes no se leyó el arte); cada año nuevo aparece solo. */
const FIRST_YEAR = 2026;
const YEARS = Array.from(
  { length: new Date().getFullYear() - FIRST_YEAR + 1 },
  (_, i) => FIRST_YEAR + i
).reverse();
const yearRange = (y: number) => ({ from: `${y}-01-01`, to: `${y}-12-31` });

type TabKey = 'resumen' | 'calendario' | 'tiendas' | 'productos';
const TABS: { key: TabKey; label: string }[] = [
  { key: 'resumen', label: 'Resumen' },
  { key: 'calendario', label: 'Calendario' },
  { key: 'tiendas', label: 'Tiendas' },
  { key: 'productos', label: 'Productos' },
];

export default function PromotedProducts() {
  const [tab, setTab] = useState<TabKey>('resumen');
  const [from, setFrom] = useState(yearRange(YEARS[0]).from);
  const [to, setTo] = useState(yearRange(YEARS[0]).to);
  const [term, setTerm] = useState('');
  const [store, setStore] = useState<Store | null>(null);
  const [q, setQ] = useState('');
  const search = useStoreSearch(term);

  const year = YEARS.find((y) => from === yearRange(y).from && to === yearRange(y).to) ?? '';
  const pickRange = useCallback((f: string, t: string) => {
    setFrom(f);
    setTo(t);
  }, []);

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

  // Tocar una tienda en la pestaña Tiendas filtra todo el reporte por ella.
  const pickStore = useCallback((s: PromotedStore) => {
    setStore({ _id: s.id, name: s.name } as Store);
    setTab('resumen');
  }, []);

  // Semana de una fecha especial → ese rango, en la pestaña Productos.
  const pickOccasionWeek = useCallback(
    (f: string, t: string) => {
      pickRange(f, t);
      setTab('productos');
    },
    [pickRange]
  );

  const download = () => {
    const scope = `${store?.slug || store?.name || 'todas'}_${from}_${to}`;
    if (tab === 'tiendas') {
      downloadCsv(
        `productos-promocionados_tiendas_${from}_${to}.csv`,
        [
          '#',
          'Tienda',
          'Campañas con productos',
          'Productos distintos',
          'Mensajes enviados',
          'Lo que más promociona',
        ],
        (report.data?.stores ?? []).map((s, i) => [
          i + 1,
          s.name,
          s.campaigns,
          s.products,
          s.sent,
          s.top.map((t) => `${t.name} (${t.campaigns})`).join('; '),
        ])
      );
      return;
    }
    downloadCsv(
      `productos-promocionados_${scope}.csv`,
      [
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
      ],
      rows.map((p) => [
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
      ])
    );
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
            {store ? `${store.name} · ` : 'Todas las tiendas · '}leído del arte de las campañas
            completadas
          </Typography>
        </Box>
        <Button
          variant="outlined"
          startIcon={<DownloadRoundedIcon />}
          onClick={download}
          disabled={!products.length}
        >
          {tab === 'tiendas' ? 'Descargar tiendas (CSV)' : 'Descargar productos (CSV)'}
        </Button>
      </Stack>

      <Stack
        direction={{ xs: 'column', md: 'row' }}
        gap={1.5}
        sx={{ mb: 1 }}
      >
        <TextField
          select
          size="small"
          label="Año"
          value={year}
          onChange={(e) =>
            pickRange(yearRange(Number(e.target.value)).from, yearRange(Number(e.target.value)).to)
          }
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
          sx={{ width: { xs: '100%', md: 360 } }}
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
      </Stack>

      <Tabs
        value={tab}
        onChange={(_, v: TabKey) => setTab(v)}
        sx={{ mb: 2, borderBottom: 1, borderColor: 'divider' }}
      >
        {TABS.map((t) => (
          <Tab
            key={t.key}
            value={t.key}
            label={t.label}
          />
        ))}
      </Tabs>

      {report.isError && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
        >
          No se pudo cargar el reporte.
        </Alert>
      )}
      {report.isFetching && <LinearProgress sx={{ mb: 1 }} />}

      {report.data && tab === 'resumen' && <PromotedProductsCharts report={report.data} />}
      {report.data && tab === 'calendario' && (
        <PromotedProductsCalendar
          days={report.data.days}
          occasions={report.data.occasions}
          from={from}
          to={to}
          onPickRange={pickOccasionWeek}
        />
      )}
      {report.data && tab === 'tiendas' && (
        <PromotedProductsStoresTable
          rows={report.data.stores}
          onPickStore={pickStore}
        />
      )}
      {tab === 'productos' && (
        <>
          <TextField
            size="small"
            label="Buscar producto"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            sx={{ mb: 1.5, width: { xs: '100%', sm: 360 } }}
          />
          <PromotedProductsTable
            rows={rows}
            rankOf={rankOf}
          />
        </>
      )}

      {report.data && (
        <Typography
          component="p"
          sx={{ fontSize: 12, color: 'text.secondary', mt: 2 }}
        >
          Leído del arte (o la lista de productos) de las campañas completadas. No incluye campañas
          de solo texto.
          {report.data.coveredUntil &&
            ` Incluye campañas hasta el ${new Date(report.data.coveredUntil).toLocaleDateString(
              'es'
            )}; las nuevas se leen solas cada 6 horas.`}
        </Typography>
      )}
    </Box>
  );
}
