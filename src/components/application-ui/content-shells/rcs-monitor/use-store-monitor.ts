'use client';

import {
  fetchMessaging,
  fetchOverview,
  fetchStoreCampaignClicks,
  fetchStoreCampaignTitles,
  fetchStoreShortlinks,
  type AnalyticsFilters,
} from '@/services/analytics.service';
import { sendMerchantWhatsApp } from '@/services/bot.service';
import { fetchOrderStats, fetchStoreOrders, pingHealthTarget } from '@/services/monitor.service';
import { generateQr } from '@/services/qr.service';
import { getAllStores, type Store } from '@/services/store.service';
import { useMutation, useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { MERCHANT_ORIGIN } from 'src/utils/sweepstouch-urls';

/** El panel del dueño: con código de acceso entra directo a sus pedidos. */
export function ownerPanelUrl(store: Pick<Store, 'accessCode'>) {
  return store.accessCode
    ? `${MERCHANT_ORIGIN}/?ac=${encodeURIComponent(store.accessCode)}&r=orders`
    : `${MERCHANT_ORIGIN}/orders`;
}

/** Ventas en línea de la tienda: pedidos pagados, ventas netas y forma de pago. */
export function useOrderStats(storeId: string) {
  return useQuery({
    queryKey: ['monitor-order-stats', storeId],
    queryFn: () => fetchOrderStats(storeId),
    retry: 1,
  });
}

/** Los cinco pasos del embudo: enviados, entregados, clics, listas y pedidos pagados. */
export function useStoreFunnel(store: Store, dates: AnalyticsFilters) {
  const messaging = useQuery({
    queryKey: ['monitor-funnel-messaging', store._id, dates],
    queryFn: () => fetchMessaging({ ...dates, storeId: store._id }),
    retry: 1,
  });
  const overview = useQuery({
    queryKey: ['monitor-funnel-overview', store._id, dates],
    queryFn: () => fetchOverview({ ...dates, storeId: store._id }),
    retry: 1,
  });
  const links = useQuery({
    queryKey: ['monitor-funnel-shortlinks', store.slug],
    queryFn: () => fetchStoreShortlinks(store.slug || '', 500),
    enabled: !!store.slug,
    retry: 1,
  });
  const orders = useQuery({
    queryKey: ['monitor-funnel-orders', store._id],
    queryFn: () => fetchOrderStats(store._id),
    retry: 1,
  });

  return {
    loading: messaging.isLoading || overview.isLoading || links.isLoading || orders.isLoading,
    sent: messaging.data?.total || 0,
    delivered: messaging.data?.delivered || 0,
    clicks: links.data?.totalClicks || 0,
    lists: overview.data?.shoppingLists?.total || 0,
    paid: orders.data?.kpis?.orders || 0,
  };
}

/** Pedidos pagados de la tienda; se vuelve a consultar solo cada minuto. */
export function usePaidOrders(storeId: string) {
  return useQuery({
    queryKey: ['monitor-alerts-paid', storeId],
    queryFn: () => fetchStoreOrders(storeId, { status: 'paid', limit: 100 }),
    refetchInterval: 60_000,
    retry: 1,
  });
}

/** Le escribe al dueño por WhatsApp (lo manda el bot) con el enlace a su panel. */
export function useNotifyOwner(store: Store) {
  return useMutation({
    mutationFn: async () => {
      if (!store.phoneNumber) throw new Error('no-phone');
      return sendMerchantWhatsApp({
        phoneNumber: store.phoneNumber,
        message: `*${
          store.name
        }* — tienes pedidos en línea por revisar.\n\nEntra a tu panel: ${ownerPanelUrl(store)}`,
      });
    },
    onSuccess: (result) =>
      result?.sent
        ? toast.success('Se le avisó al dueño por WhatsApp')
        : toast.error('No se pudo avisar. Revisa el teléfono del dueño.'),
    onError: () => toast.error('No se pudo enviar el WhatsApp. Inténtalo de nuevo.'),
  });
}

/** Enlaces cortos que se les mandaron a los clientes de la tienda. */
export function useStoreLinks(store: Store) {
  return useQuery({
    queryKey: ['monitor-shortlinks', store.slug],
    queryFn: () => fetchStoreShortlinks(store.slug!, 100),
    enabled: !!store.slug,
    retry: 1,
  });
}

/** Clics por campaña, con el título de cada campaña para rotular la gráfica. */
export function useCampaignClicks(store: Store) {
  const clicks = useQuery({
    queryKey: ['monitor-campaign-clicks', store.slug],
    queryFn: () => fetchStoreCampaignClicks(store.slug!),
    enabled: !!store.slug,
    retry: 1,
  });
  const titles = useQuery({
    queryKey: ['monitor-campaign-titles', store._id],
    queryFn: () => fetchStoreCampaignTitles(store._id),
    enabled: !!store._id,
    retry: 1,
  });
  return {
    loading: clicks.isLoading,
    rows: clicks.data?.campaigns || [],
    titles: titles.data || {},
  };
}

/** Genera el código QR de un enlace. */
export function useQrCode() {
  return useMutation({
    mutationFn: (url: string) => generateQr({ url, size: 420, margin: 2 }),
  });
}

/** Lo que se compara entre dos tiendas. */
export function useStoreSnapshot(store: Store | null) {
  const overview = useQuery({
    queryKey: ['cmp-overview', store?._id],
    queryFn: () => fetchOverview({ storeId: store!._id }),
    enabled: !!store?._id,
    retry: 1,
  });
  const orders = useQuery({
    queryKey: ['cmp-orders', store?._id],
    queryFn: () => fetchOrderStats(store!._id),
    enabled: !!store?._id,
    retry: 1,
  });
  const links = useQuery({
    queryKey: ['cmp-links', store?.slug],
    queryFn: () => fetchStoreShortlinks(store!.slug!, 500),
    enabled: !!store?.slug,
    retry: 1,
  });
  return {
    loading: overview.isLoading || orders.isLoading || links.isLoading,
    metrics: {
      links: links.data?.count ?? 0,
      clicks: links.data?.totalClicks ?? 0,
      lists: overview.data?.shoppingLists?.total ?? 0,
      paid: orders.data?.kpis?.orders ?? 0,
      customers: orders.data?.kpis?.uniqueCustomers ?? 0,
      sales: orders.data?.kpis?.netRevenueCents ?? 0,
    },
  };
}

export type StoreMetrics = ReturnType<typeof useStoreSnapshot>['metrics'];

/** Todas las tiendas, para elegir contra cuál comparar. */
export function useAllStores() {
  return useQuery({ queryKey: ['stores'], queryFn: getAllStores, staleTime: 300_000 });
}

/* ─── Estado del sistema ──────────────────────────────────────────────────── */

const HEALTH_TARGETS: { name: string; url: string; params?: Record<string, unknown> }[] = [
  { name: 'Estadísticas', url: '/tracking/analytics/stores' },
  { name: 'Tiendas', url: '/store', params: { page: 1, limit: 1 } },
  { name: 'Campañas', url: '/campaigns/filter', params: { limit: 1 } },
];

/** Más de 1,2 segundos en responder ya se nota en el panel. */
const SLOW_MS = 1200;

export type ServiceStatus = { name: string; status: 'ok' | 'slow' | 'down'; ms: number };

async function pingServices(): Promise<ServiceStatus[]> {
  return Promise.all(
    HEALTH_TARGETS.map(async (target) => {
      const start = performance.now();
      try {
        await pingHealthTarget(target.url, target.params);
        const ms = Math.round(performance.now() - start);
        return {
          name: target.name,
          ms,
          status: ms < SLOW_MS ? ('ok' as const) : ('slow' as const),
        };
      } catch {
        return {
          name: target.name,
          ms: Math.round(performance.now() - start),
          status: 'down' as const,
        };
      }
    })
  );
}

/** Prueba los tres servicios de los que depende la pantalla, cada 30 segundos. */
export function useServicesHealth() {
  return useQuery({
    queryKey: ['monitor-health'],
    queryFn: pingServices,
    refetchInterval: 30_000,
    retry: 0,
  });
}
