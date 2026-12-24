/** Números que sólo pide el panel de UNA tienda: lo del mes en curso y cuántas hay por estado. */
import { campaignListKeys } from '@/hooks/fetching/campaigns/useInvalidateCampaigns';
import { campaignClient, type FilterCampaignParams } from '@/services/campaing.service';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { currentMonthRange } from './campaign-kpis';

type StatsParams = Omit<FilterCampaignParams, 'page' | 'limit'>;

const statsQuery = (params: StatsParams, enabled: boolean) => ({
  // Misma clave que los KPIs del listado: se refrescan juntos al crear, editar o borrar.
  queryKey: [campaignListKeys.stats, params],
  queryFn: () => campaignClient.getFilterStats(params),
  enabled,
  staleTime: 30_000,
  refetchOnWindowFocus: 'always' as const,
});

/** Campañas ya enviadas este mes (con su audiencia, entrega y costo) y las que faltan por salir. */
export function useStoreMonthNumbers(storeId?: string) {
  const range = useMemo(() => currentMonthRange(), []);
  const sent = useQuery(statsQuery({ ...range, storeId, status: 'completed' }, !!storeId));
  const scheduled = useQuery(statsQuery({ ...range, storeId, status: 'scheduled' }, !!storeId));
  return {
    sent: sent.data,
    scheduled: scheduled.data?.total ?? 0,
    loading: sent.isPending,
  };
}

/**
 * Cuántas campañas hay en cada estado con los demás filtros puestos: es el número que
 * acompaña a cada pestaña. `undefined` hasta la primera respuesta.
 */
export function useStatusCounts(
  params: StatsParams,
  enabled: boolean
): Record<string, number> | undefined {
  const withoutStatus = useMemo(() => ({ ...params, status: undefined }), [params]);
  const { data } = useQuery(statsQuery(withoutStatus, enabled));
  return useMemo(() => (data ? { ...data.byStatus, all: data.total } : undefined), [data]);
}
