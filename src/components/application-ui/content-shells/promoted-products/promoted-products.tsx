'use client';

/**
 * Productos promocionados en el arte de las campañas: resumen con gráficas, calendario con
 * fechas especiales, tienda por tienda y la tabla completa de productos.
 * Las imágenes ya las leyó la IA y están guardadas: esta pantalla sólo filtra, sin volver a
 * leer (ni pagar) nada.
 *
 * Shell: único que conoce React Query. Al abrir pide sólo el resumen (liviano); el ranking
 * completo se pide recién en la pestaña Productos o al descargarlo. Las pestañas pesadas
 * (gráficas, calendario) se cargan aparte para que la página abra rápido.
 */
import {
  promotedProductsListOptions,
  usePromotedProductsList,
  usePromotedProductsSummary,
} from '@/hooks/fetching/campaigns/usePromotedProducts';
import type { PromotedProduct, PromotedStore } from '@/services/promotedProducts.service';
import DownloadRoundedIcon from '@mui/icons-material/DownloadRounded';
import LocalOfferRoundedIcon from '@mui/icons-material/LocalOfferRounded';
import {
  Alert,
  Box,
  Button,
  LinearProgress,
  Skeleton,
  Stack,
  Tab,
  Tabs,
  Typography,
} from '@mui/material';
import { useQueryClient } from '@tanstack/react-query';
import dynamic from 'next/dynamic';
import { useCallback, useState } from 'react';
import toast from 'react-hot-toast';
import { downloadCsv } from './constants';
import PromotedProductsFilters from './promoted-products-filters';
import PromotedProductsStoresTable from './promoted-products-stores-table';
import PromotedProductsTable from './promoted-products-table';
import { usePromotedFilters } from './use-promoted-filters';

const TabSkeleton = () => (
  <Skeleton
    variant="rounded"
    height={420}
    sx={{ borderRadius: 3 }}
  />
);
const PromotedProductsCharts = dynamic(() => import('./promoted-products-charts'), {
  ssr: false,
  loading: TabSkeleton,
});
const PromotedProductsCalendar = dynamic(() => import('./promoted-products-calendar'), {
  ssr: false,
  loading: TabSkeleton,
});

type TabKey = 'resumen' | 'calendario' | 'tiendas' | 'productos';
const TABS: { key: TabKey; label: string }[] = [
  { key: 'resumen', label: 'Resumen' },
  { key: 'calendario', label: 'Calendario' },
  { key: 'tiendas', label: 'Tiendas' },
  { key: 'productos', label: 'Productos' },
];
const NO_PRODUCTS: PromotedProduct[] = []; // referencia estable: no dispara recálculos

const PRODUCTS_HEAD = [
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
const STORES_HEAD = [
  '#',
  'Tienda',
  'Campañas con productos',
  'Productos distintos',
  'Mensajes enviados',
  'Lo que más promociona',
];

export default function PromotedProducts() {
  const [tab, setTab] = useState<TabKey>('resumen');
  const [downloading, setDownloading] = useState(false);
  const {
    from,
    to,
    year,
    store,
    params,
    setFrom,
    setTo,
    setStore,
    pickRange,
    pickYear,
    pickStore,
  } = usePromotedFilters();
  const queryClient = useQueryClient();

  const { data: report, isError, isFetching } = usePromotedProductsSummary(params);
  const { data: products = NO_PRODUCTS, isFetching: loadingProducts } = usePromotedProductsList(
    params,
    tab === 'productos'
  );

  // Tocar una tienda en la pestaña Tiendas filtra todo el reporte por ella.
  const openStore = useCallback(
    (s: PromotedStore) => {
      pickStore(s);
      setTab('resumen');
    },
    [pickStore]
  );

  // Semana de una fecha especial → ese rango, en la pestaña Productos.
  const openWeek = useCallback(
    (f: string, t: string) => {
      pickRange(f, t);
      setTab('productos');
    },
    [pickRange]
  );

  const download = useCallback(async () => {
    if (tab === 'tiendas') {
      downloadCsv(
        `productos-promocionados_tiendas_${params.from}_${params.to}.csv`,
        STORES_HEAD,
        (report?.stores ?? []).map((s, i) => [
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
    setDownloading(true);
    try {
      // El ranking completo se baja recién acá (si ya estaba en caché, sale al instante).
      const all = await queryClient.fetchQuery(promotedProductsListOptions(params));
      downloadCsv(
        `productos-promocionados_${store?.slug || store?.name || 'todas'}_${params.from}_${
          params.to
        }.csv`,
        PRODUCTS_HEAD,
        all.map((p, i) => [
          i + 1,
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
    } catch {
      toast.error('No se pudo descargar el reporte');
    } finally {
      setDownloading(false);
    }
  }, [tab, params, report?.stores, store?.slug, store?.name, queryClient]);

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
          disabled={!report?.distinctProducts || downloading}
        >
          {downloading
            ? 'Preparando…'
            : tab === 'tiendas'
              ? 'Descargar tiendas (CSV)'
              : 'Descargar productos (CSV)'}
        </Button>
      </Stack>

      <PromotedProductsFilters
        from={from}
        to={to}
        year={year}
        store={store}
        onFrom={setFrom}
        onTo={setTo}
        onYear={pickYear}
        onStore={setStore}
      />

      <Tabs
        value={tab}
        onChange={(_, v: TabKey) => setTab(v)}
        sx={{ mb: 2, borderBottom: 1, borderColor: 'divider' }}
      >
        {TABS.map(({ key, label }) => (
          <Tab
            key={key}
            value={key}
            label={label}
          />
        ))}
      </Tabs>

      {isError && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
        >
          No se pudo cargar el reporte.
        </Alert>
      )}
      <Box sx={{ height: 4, mb: 1 }}>
        {(isFetching || (tab === 'productos' && loadingProducts)) && <LinearProgress />}
      </Box>

      {!report && !isError && <TabSkeleton />}
      {report && tab === 'resumen' && <PromotedProductsCharts report={report} />}
      {report && tab === 'calendario' && (
        <PromotedProductsCalendar
          days={report.days}
          occasions={report.occasions}
          from={params.from}
          to={params.to}
          onPickRange={openWeek}
        />
      )}
      {report && tab === 'tiendas' && (
        <PromotedProductsStoresTable
          rows={report.stores}
          onPickStore={openStore}
        />
      )}
      {tab === 'productos' && (
        <PromotedProductsTable
          products={products}
          loading={loadingProducts}
        />
      )}

      {report && (
        <Typography
          component="p"
          sx={{ fontSize: 12, color: 'text.secondary', mt: 2 }}
        >
          Leído del arte (o la lista de productos) de las campañas completadas. No incluye campañas
          de solo texto.
          {report.coveredUntil &&
            ` Incluye campañas hasta el ${new Date(report.coveredUntil).toLocaleDateString(
              'es'
            )}; las nuevas se leen solas cada 6 horas.`}
        </Typography>
      )}
    </Box>
  );
}
