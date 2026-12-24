'use client';

import { campaignListKeys } from '@/hooks/fetching/campaigns/useInvalidateCampaigns';
import { campaignClient } from '@/services/campaing.service';
import type { FilterStatsResponse } from '@/services/campaing.service';
import AddCircleOutlineRoundedIcon from '@mui/icons-material/AddCircleOutlineRounded';
import ScienceRoundedIcon from '@mui/icons-material/ScienceRounded';
import {
  Box,
  Button,
  CircularProgress,
  LinearProgress,
  Typography,
} from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import ExportButton from '../../buttons/export-button';
import { PageHero } from '../../content-shells/store-managment/panel-kit';
import { CampaignKpis } from './CampaignKpis';
import Results from './results';
import { useStatusCounts, useStoreMonthNumbers } from './use-store-campaign-numbers';

/** Botones de la portada: mismo alto y radio que en Tiendas. */
const heroBtn = {
  height: 44,
  px: 2,
  borderRadius: '12px',
  textTransform: 'none' as const,
  fontWeight: 700,
  color: 'text.secondary',
  borderColor: 'divider',
  '&:hover': { borderColor: 'text.disabled', bgcolor: 'action.hover' },
};

interface CampaignsGridProps {
  storeId?: string;
  forceCards?: boolean;
  /** Panel de una tienda: la campaña que se puede repetir (la última) y cómo repetirla. */
  duplicableId?: string;
  onDuplicate?: () => void;
}

/** KPIs en cero mientras llega la primera respuesta. */
const EMPTY_STATS: FilterStatsResponse = {
  ok: true,
  total: 0,
  byStatus: {},
  byType: {},
  byPlatform: {},
  messages: {
    totalSent: 0,
    totalQueued: 0,
    totalNotSent: 0,
    totalErrors: 0,
    totalAudience: 0,
    avgDeliveryRate: 0,
    totalCost: 0,
    totalDelivered: 0,
    totalSmsSent: 0,
    totalMmsSent: 0,
  },
};

/** Listado de campañas (de la red o de una tienda): portada, KPIs del filtro y resultados. */
function CampaignsGrid({
  storeId,
  forceCards = false,
  duplicableId,
  onDuplicate,
}: CampaignsGridProps) {
  // En el listado general los filtros viven en la URL: recargar o compartir el
  // link deja la misma vista. Dentro del panel de una tienda (storeId) no, ahí
  // la URL ya la usa la pestaña (?tag=).
  const router = useRouter();
  const params = useSearchParams();
  const syncUrl = !storeId;
  const [filters, setFilters] = useState(() => {
    const p = (k: string) => (syncUrl && params.get(k)) || '';
    return {
      // En una tienda se entra viendo lo que está por salir, como en el diseño.
      status: storeId ? 'scheduled' : p('status'),
      title: p('title'),
      storeName: p('storeName'),
      type: p('type'),
      platform: p('platform'),
      circularss: p('circularss'),
      deliveryRate: p('deliveryRate'),
      startDate: p('startDate'),
      endDate: p('endDate'),
      page: Number(p('page')) || 1,
      limit: Number(p('limit')) || 15,
      storeId,
    };
  });
  const { t } = useTranslation();

  const { data, isPending, error, refetch, isFetching } = useQuery({
    queryKey: [campaignListKeys.list, filters],
    queryFn: () => campaignClient.getFilteredCampaigns(filters),
    staleTime: 30_000,
    placeholderData: (prev) => prev,
    // Crear y editar abren otra pestaña: al volver a ésta el listado se pone al día solo.
    refetchOnWindowFocus: 'always',
  });

  // Los KPIs siguen TODOS los filtros del listado (también la tasa de entrega), no la página.
  const statsParams = useMemo(
    () => ({
      status: filters.status || undefined,
      title: filters.title || undefined,
      type: filters.type || undefined,
      platform: filters.platform || undefined,
      circularss: filters.circularss || undefined,
      deliveryRate: filters.deliveryRate || undefined,
      startDate: filters.startDate || undefined,
      endDate: filters.endDate || undefined,
      storeId: filters.storeId || undefined,
    }),
    [
      filters.status,
      filters.title,
      filters.type,
      filters.platform,
      filters.circularss,
      filters.deliveryRate,
      filters.startDate,
      filters.endDate,
      filters.storeId,
    ]
  );

  const { data: stats, isFetching: statsFetching } = useQuery({
    queryKey: [campaignListKeys.stats, statsParams],
    queryFn: () => campaignClient.getFilterStats(statsParams),
    staleTime: 30_000,
    placeholderData: (prev) => prev ?? EMPTY_STATS,
    refetchOnWindowFocus: 'always',
  });

  // Sólo en una tienda: los cuatro números del mes y el conteo de cada pestaña.
  const month = useStoreMonthNumbers(storeId);
  const counts = useStatusCounts(statsParams, !!storeId);
  const hasScheduled = counts ? (counts.scheduled ?? 0) > 0 : undefined;
  // Si no hay nada programado, la pestaña de entrada quedaría vacía: se pasa a "Todas".
  // Una sola vez, y nunca después de que la persona eligió una pestaña.
  const autoTab = useRef(!!storeId);
  useEffect(() => {
    if (!autoTab.current || hasScheduled === undefined) return;
    autoTab.current = false;
    if (!hasScheduled) setFilters((f) => (f.status === 'scheduled' ? { ...f, status: '' } : f));
  }, [hasScheduled]);

  // ✅ MUST be before any early return — Rules of Hooks
  const handleSetFilters = useCallback(
    (next: typeof filters) => {
      autoTab.current = false;
      setFilters(next);
      if (!syncUrl) return;
      const qs = new URLSearchParams();
      for (const [k, v] of Object.entries(next)) {
        if (k === 'storeId' || v === '' || v == null) continue;
        if ((k === 'page' && v === 1) || (k === 'limit' && v === 15)) continue;
        qs.set(k, String(v));
      }
      const q = qs.toString();
      router.replace(q ? `?${q}` : window.location.pathname, { scroll: false });
    },
    [syncUrl, router]
  );

  if (isPending) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        height="300px"
      >
        <CircularProgress size={48} />
      </Box>
    );
  }

  if (error) {
    return (
      <Box
        textAlign="center"
        py={4}
      >
        <Typography
          color="error"
          gutterBottom
        >
          No se pudieron cargar las campañas.
        </Typography>
        <Button
          variant="outlined"
          size="small"
          onClick={() => refetch()}
        >
          Reintentar
        </Button>
      </Box>
    );
  }

  const s = stats ?? EMPTY_STATS;
  const isLoading = statsFetching && !stats;

  return (
    <>
      {/* En el panel de una tienda la cabecera la pone el marco de la sección
          (título, Exportar, Nueva campaña): acá sólo va en el listado de la red. */}
      {!storeId && (
        <Box sx={{ mb: 1.5 }}>
          <PageHero
            eyebrow={storeId ? 'Tienda · Campañas' : 'Management · Campaigns'}
            title={storeId ? t('Campañas') : t('Campañas de la red')}
            subtitle={
              stats
                ? `${(stats.total ?? 0).toLocaleString()} envíos · ${(
                    stats.messages?.totalAudience ?? 0
                  ).toLocaleString()} personas alcanzadas`
                : undefined
            }
            actions={
              <>
                <ExportButton
                  eventName="campaigns:export"
                  emitOnly
                  variant="outlined"
                  sx={heroBtn}
                >
                  Exportar
                </ExportButton>

                {/* Enviar prueba vivía como ítem suelto del menú lateral. Es una
                    acción sobre campañas, no una sección: acá está donde se usa
                    y el menú deja de tener un renglón más que leer. */}
                {!storeId && (
                  <Button
                    component={Link}
                    href="/admin/management/campaings/send-test"
                    variant="outlined"
                    startIcon={<ScienceRoundedIcon />}
                    sx={heroBtn}
                  >
                    Enviar prueba
                  </Button>
                )}

                {/* En la vista de tienda las campañas se crean con los botones del
                    header del panel (Crear campaña / RCS / Quick) — este link genérico
                    no precarga la tienda, así que ahí no va. */}
                {!storeId && (
                  <Button
                    component={Link}
                    href="/admin/management/campaings/create"
                    variant="contained"
                    disableElevation
                    startIcon={<AddCircleOutlineRoundedIcon />}
                    sx={{ ...heroBtn, color: undefined, borderColor: undefined }}
                  >
                    Nueva campaña
                  </Button>
                )}
              </>
            }
          />
        </Box>
      )}

      {/* Resumen de mensajes: enviados, llegaron, fallaron, texto vs imagen, costo.
          Compactable y con su explicación a pedido (CampaignKpis). */}
      <Box sx={{ mb: storeId ? 0 : 1 }}>
        {(isFetching || statsFetching) && !isPending && (
          <LinearProgress sx={{ mb: 1.5, borderRadius: 1, height: 2, opacity: 0.5 }} />
        )}

        <CampaignKpis
          stats={s}
          loading={isLoading}
          scope={storeId ? 'store' : 'network'}
          month={
            storeId
              ? { sent: month.sent ?? EMPTY_STATS, scheduled: month.scheduled, loading: month.loading }
              : undefined
          }
        />
      </Box>

      <Results
        campaigns={data?.data || []}
        filters={filters}
        setFilters={handleSetFilters}
        total={data?.total || 0}
        storeId={storeId}
        isLoading={isFetching}
        forceCards={forceCards}
        counts={counts}
        duplicableId={duplicableId}
        onDuplicate={onDuplicate}
      />
    </>
  );
}

export default CampaignsGrid;
