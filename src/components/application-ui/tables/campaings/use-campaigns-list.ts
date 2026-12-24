/** Datos del listado de campañas: filtros (en la URL en el listado general), página y resumen. */
import { campaignListKeys } from '@/hooks/fetching/campaigns/useInvalidateCampaigns';
import { campaignClient, type FilterStatsResponse } from '@/services/campaing.service';
import { useQuery } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useStatusCounts } from './use-store-campaign-numbers';

export interface CampaignListFilters {
  status?: string;
  title?: string;
  storeName?: string;
  type?: string;
  platform?: string;
  circularss?: string;
  deliveryRate?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
  storeId?: string;
}

export const DEFAULT_PAGE_SIZE = 15;

/** Filtros con los que arranca el listado. `search` sólo llega en el listado general. */
export function initialFilters(
  search: Pick<URLSearchParams, 'get'> | null,
  storeId?: string
): CampaignListFilters {
  const p = (key: string) => search?.get(key) || '';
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
    limit: Number(p('limit')) || DEFAULT_PAGE_SIZE,
    storeId,
  };
}

/** Los filtros como query string: sin vacíos, sin la tienda y sin los valores por defecto. */
export function filtersToQuery(filters: CampaignListFilters): string {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (key === 'storeId' || value === '' || value == null) continue;
    if ((key === 'page' && value === 1) || (key === 'limit' && value === DEFAULT_PAGE_SIZE)) continue;
    qs.set(key, String(value));
  }
  return qs.toString();
}

/** KPIs en cero mientras llega la primera respuesta. */
export const EMPTY_STATS: FilterStatsResponse = {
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

export function useCampaignsList(storeId?: string) {
  // En el listado general los filtros viven en la URL: recargar o compartir el link deja la
  // misma vista. Dentro del panel de una tienda no, ahí la URL ya la usa la pestaña (?tag=).
  const router = useRouter();
  const search = useSearchParams();
  const syncUrl = !storeId;
  const [filters, setFilters] = useState(() => initialFilters(syncUrl ? search : null, storeId));

  const list = useQuery({
    queryKey: [campaignListKeys.list, filters],
    queryFn: () => campaignClient.getFilteredCampaigns(filters),
    staleTime: 30_000,
    placeholderData: (prev) => prev,
    // Crear y editar abren otra pestaña: al volver a ésta el listado se pone al día solo.
    refetchOnWindowFocus: 'always',
  });

  // El resumen sigue TODOS los filtros del listado (también la tasa de entrega), no la página.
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

  const stats = useQuery({
    queryKey: [campaignListKeys.stats, statsParams],
    queryFn: () => campaignClient.getFilterStats(statsParams),
    staleTime: 30_000,
    placeholderData: (prev) => prev ?? EMPTY_STATS,
    refetchOnWindowFocus: 'always',
  });

  // Sólo en una tienda: cuántas campañas hay en cada pestaña.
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

  const changeFilters = useCallback(
    (next: CampaignListFilters) => {
      autoTab.current = false;
      setFilters(next);
      if (!syncUrl) return;
      const query = filtersToQuery(next);
      router.replace(query ? `?${query}` : window.location.pathname, { scroll: false });
    },
    [syncUrl, router]
  );

  return {
    filters,
    setFilters: changeFilters,
    campaigns: list.data?.data || [],
    total: list.data?.total || 0,
    isPending: list.isPending,
    error: list.error,
    refetch: list.refetch,
    isFetching: list.isFetching,
    /** Las filas a la vista son de la consulta anterior: la nueva todavía viene en camino. */
    isStale: list.isPlaceholderData && list.isFetching,
    /** Algo se está poniendo al día por detrás (lista o resumen). */
    refreshing: (list.isFetching || stats.isFetching) && !list.isPending,
    stats: stats.data ?? EMPTY_STATS,
    statsLoading: stats.isFetching && !stats.data,
    counts,
  };
}
