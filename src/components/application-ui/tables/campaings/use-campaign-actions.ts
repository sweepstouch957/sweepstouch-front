/** Acciones del listado de campañas: borrar una programada y exportar todo lo filtrado. */
import { useInvalidateCampaigns } from '@/hooks/fetching/campaigns/useInvalidateCampaigns';
import { campaignClient, type FilterCampaignParams } from '@/services/campaing.service';
import { useMutation } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import { deliveryPctOf, nyStart } from './campaign-constants';

const errorOf = (e: any, fallback: string) =>
  e?.response?.data?.error || e?.response?.data?.message || e?.message || fallback;

/** Borra una campaña programada y refresca listado y KPIs. El error queda en `mutation.error`. */
export function useDeleteCampaign({ onDeleted }: { onDeleted: () => void }) {
  const invalidateCampaigns = useInvalidateCampaigns();
  const mutation = useMutation({
    mutationFn: (id: string) => campaignClient.deleteCampaign(id),
    onSuccess: () => {
      invalidateCampaigns();
      toast.success('Campaña eliminada.');
      onDeleted();
    },
  });
  return {
    ...mutation,
    errorMessage: mutation.isError
      ? errorOf(mutation.error, 'No se pudo eliminar la campaña. Inténtalo de nuevo.')
      : undefined,
  };
}

const EXPORT_PAGE = 500;
const EXPORT_MAX_PAGES = 5000;

/** Todas las páginas del filtro actual, a un .xlsx. */
async function exportCampaigns(filters: FilterCampaignParams): Promise<void> {
  const base: FilterCampaignParams = { ...filters };
  delete base.page;
  delete base.limit;
  let all: any[] = [];
  for (let page = 1; page <= EXPORT_MAX_PAGES; page += 1) {
    const res: any = await campaignClient.getFilteredCampaigns({
      ...base,
      page,
      limit: EXPORT_PAGE,
    });
    const data = res?.data ?? res?.items ?? [];
    all = all.concat(data);
    if (data.length < EXPORT_PAGE) break;
  }
  const rows = all.map((c: any) => {
    const start = nyStart(c?.startDate, 'yyyy-MM-dd');
    return {
      store: c?.store?.name ?? '',
      type: c?.type ?? '',
      platform: c?.platform ?? '',
      // Día y hora, los dos en hora de Nueva York.
      startDate: start?.day ?? '',
      nyTime: start?.time ?? '',
      audience: c?.audience ?? 0,
      cost: c?.cost ?? 0,
      status: c?.status ?? '',
      deliveryRate: c?.sent ? deliveryPctOf(c) : 0,
    };
  });
  const xlsx = await import('xlsx');
  const ws = xlsx.utils.json_to_sheet(rows);
  const wb = xlsx.utils.book_new();
  xlsx.utils.book_append_sheet(wb, ws, 'Campaigns');
  xlsx.writeFile(wb, 'campaigns_listing.xlsx');
}

/**
 * Exporta al recibir el evento `campaigns:export` (lo emite el botón Exportar de la portada,
 * que vive fuera del listado). Usa siempre los filtros del momento.
 */
export function useCampaignsExport(filters: FilterCampaignParams) {
  const filtersRef = useRef(filters);
  useEffect(() => {
    filtersRef.current = filters;
  }, [filters]);

  const { mutate } = useMutation({
    mutationFn: exportCampaigns,
    onError: (e) => {
      console.error('Export campaigns failed', e);
      toast.error('No se pudieron exportar las campañas. Inténtalo de nuevo.');
    },
  });

  useEffect(() => {
    const handler = () => mutate(filtersRef.current || {});
    window.addEventListener('campaigns:export', handler);
    return () => window.removeEventListener('campaigns:export', handler);
  }, [mutate]);
}
