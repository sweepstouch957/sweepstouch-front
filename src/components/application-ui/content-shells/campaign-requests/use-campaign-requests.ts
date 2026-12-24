'use client';

import {
  campaignRequestService,
  type CampaignRequest,
  type ListRequestsParams,
} from '@/services/campaign-request.service';
import { getStores } from '@/services/store.service';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';

/** Cuántas solicitudes hay en total y en cada estado. */
export function useRequestStats() {
  return useQuery({
    queryKey: ['campaign-requests-stats'],
    queryFn: () => campaignRequestService.getStats(),
  });
}

/** Una página de solicitudes; el filtro por estado y por tienda lo resuelve el servidor. */
export function useRequests(params: ListRequestsParams) {
  return useQuery({
    queryKey: ['campaign-requests', params],
    queryFn: () => campaignRequestService.list(params),
    // Al filtrar o cambiar de página se queda la lista anterior en vez de parpadear.
    placeholderData: keepPreviousData,
  });
}

/** Tiendas que coinciden con lo escrito en el filtro. No busca con menos de 2 letras. */
export function useStoreOptions(search: string) {
  return useQuery({
    queryKey: ['stores-autocomplete', search],
    queryFn: () => getStores({ search, limit: 15, page: 1, status: 'all' }),
    enabled: search.length >= 2,
    staleTime: 30_000,
    select: (response) => response.data ?? [],
  });
}

export function useCampaignRequest(id: string) {
  return useQuery({
    queryKey: ['campaign-request', id],
    queryFn: () => campaignRequestService.getById(id),
  });
}

/** Manda un diseño a la tienda. El servidor se lo envía por WhatsApp al dueño. */
export function useSendProposal(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (imageUrl: string) => campaignRequestService.uploadProposal(id, { imageUrl }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['campaign-request', id] });
      void qc.invalidateQueries({ queryKey: ['campaign-requests-stats'] });
      toast.success('Diseño enviado a la tienda por WhatsApp');
    },
    onError: () => toast.error('No se pudo enviar el diseño. Inténtalo de nuevo.'),
  });
}

/** Guarda las correcciones del pedido (nombre, fechas, notas y productos). */
export function useUpdateRequest(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Partial<CampaignRequest>) => campaignRequestService.update(id, body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['campaign-request', id] });
      toast.success('Cambios guardados');
    },
    onError: () => toast.error('No se pudieron guardar los cambios. Inténtalo de nuevo.'),
  });
}

/**
 * Ideas de diseño hechas por la IA. No se piden solas: cada pedido es una consulta a
 * la IA, así que sólo sale al llamar a `refetch` (el botón «Ideas para el diseño»).
 */
export function useDesignIdeas(id: string) {
  return useQuery({
    queryKey: ['ai-brief', id],
    queryFn: () => campaignRequestService.getAIBrief(id),
    enabled: false,
  });
}

/** Productos del catálogo general que coinciden con lo escrito. */
export function useRepositoryProducts(search: string) {
  return useQuery({
    queryKey: ['repo-products', search],
    queryFn: () => campaignRequestService.searchProducts({ q: search, limit: 30 }),
    enabled: search.length >= 2,
    staleTime: 30_000,
  });
}
