'use client';

import {
  fetchCampaignProducts,
  fetchCampaigns,
  fetchCustomers,
  fetchOverview,
  fetchProducts,
  fetchStoreShortlinks,
  fetchTimeline,
  type AnalyticsFilters,
} from '@/services/analytics.service';
import type { Store } from '@/services/store.service';
import { useQuery } from '@tanstack/react-query';

/** La tienda elegida arriba, o `null` cuando se miran todas. */
export type MonitorStore = Store | null;

/** Los números del resumen (mensajes, clientes, compras, puntos y listas). */
export function useOverview(filters: AnalyticsFilters) {
  return useQuery({
    queryKey: ['analytics-overview', filters],
    queryFn: () => fetchOverview(filters),
    retry: 1,
  });
}

/** Actividad por día, semana o mes. */
export function useTimeline(filters: AnalyticsFilters) {
  return useQuery({
    queryKey: ['analytics-timeline', filters],
    queryFn: () => fetchTimeline({ ...filters, groupBy: filters.groupBy || 'day' }),
    retry: 1,
  });
}

/** Las campañas y los productos comprados en cada una. */
export function useCampaignBreakdown(filters: AnalyticsFilters) {
  const campaigns = useQuery({
    queryKey: ['analytics-campaigns', filters],
    queryFn: () => fetchCampaigns(filters),
    retry: 1,
  });
  const products = useQuery({
    queryKey: ['analytics-campaign-products', filters],
    queryFn: () => fetchCampaignProducts(filters),
    retry: 1,
  });
  return {
    campaigns,
    // Si las campañas no cargaron, sus productos no se muestran sueltos.
    campaignProducts: campaigns.isError ? undefined : products.data,
    loadingProducts: products.isLoading,
  };
}

/** Productos comprados y productos puestos en listas. */
export function useProducts(filters: AnalyticsFilters) {
  return useQuery({
    queryKey: ['analytics-products', filters],
    queryFn: () => fetchProducts(filters),
    retry: 1,
  });
}

/** Los 15 clientes con más puntos. */
export function useTopCustomers(filters: AnalyticsFilters) {
  return useQuery({
    queryKey: ['analytics-customers', filters],
    queryFn: () => fetchCustomers({ ...filters, limit: 15 }),
    retry: 1,
  });
}

/** Actividad diaria, para sumarla por día de la semana. */
export function useDailyActivity(store: MonitorStore, dates: AnalyticsFilters) {
  return useQuery({
    queryKey: ['heat-timeline', store?._id, dates],
    queryFn: () => fetchTimeline({ ...dates, storeId: store?._id, groupBy: 'day' }),
    retry: 1,
  });
}

/** Productos para detectar lo que se quiso y no se compró. */
export function useWishedProducts(store: MonitorStore, dates: AnalyticsFilters) {
  return useQuery({
    queryKey: ['opp-products', store?._id, dates],
    queryFn: () => fetchProducts({ ...dates, storeId: store?._id }),
    retry: 1,
  });
}

/** Clientes y enlaces de la tienda, para ver quién abrió su enlace y no compró. */
export function useClickedNotBought(store: MonitorStore, dates: AnalyticsFilters) {
  const customers = useQuery({
    queryKey: ['opp-customers', store?._id, dates],
    queryFn: () => fetchCustomers({ ...dates, storeId: store?._id, limit: 500 }),
    retry: 1,
  });
  const links = useQuery({
    queryKey: ['opp-shortlinks', store?.slug],
    queryFn: () => fetchStoreShortlinks(store!.slug!, 500),
    enabled: !!store?.slug,
    retry: 1,
  });
  return { customers, links, loading: customers.isLoading || links.isLoading };
}

/** Hasta 500 clientes para buscarlos por nombre o teléfono sin ir al servidor en cada tecla. */
export function useCustomerDirectory(store: MonitorStore, dates: AnalyticsFilters) {
  return useQuery({
    queryKey: ['cust-search', store?._id, dates],
    queryFn: () => fetchCustomers({ ...dates, storeId: store?._id, limit: 500 }),
    retry: 1,
  });
}
