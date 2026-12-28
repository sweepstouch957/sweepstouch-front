import { useQueryClient, type Query } from '@tanstack/react-query';
import { useCallback } from 'react';

/** Keys de lo que cambia cuando se crea, edita o borra una campaña. */
export const campaignListKeys = {
  /** Listado paginado (tables/campaings): `['campaigns', filtros]`. */
  list: 'campaigns',
  /** KPIs del listado: `['campaigns-stats', filtros]`. */
  stats: 'campaigns-stats',
  /** La última campaña que reutiliza la campaña rápida. */
  quickLast: (storeId: string) => ['lastCampaign', storeId] as const,
  /** `useLastCampaign` (arte vigente, automatización del circular…). */
  last: ['campaign', 'last'] as const,
} as const;

/** El listado y sus KPIs; `['campaigns', 'audience', …]` es otro tablero y no se toca. */
const isListQuery = ({ queryKey }: Query) =>
  queryKey[0] === campaignListKeys.stats ||
  (queryKey[0] === campaignListKeys.list && queryKey[1] !== 'audience');

/** Refresca el listado de campañas, sus KPIs y "la última campaña" tras una mutación. */
export function useInvalidateCampaigns() {
  const queryClient = useQueryClient();
  return useCallback(
    (storeId?: string) => {
      void queryClient.invalidateQueries({ predicate: isListQuery });
      void queryClient.invalidateQueries({ queryKey: campaignListKeys.last });
      if (storeId) {
        void queryClient.invalidateQueries({ queryKey: campaignListKeys.quickLast(storeId) });
      }
    },
    [queryClient]
  );
}
