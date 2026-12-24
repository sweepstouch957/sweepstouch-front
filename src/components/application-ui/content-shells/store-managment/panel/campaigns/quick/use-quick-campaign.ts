/** Datos de la campaña rápida: la última campaña de la tienda y la creación de la copia. */
import {
  campaignListKeys,
  useInvalidateCampaigns,
} from '@/hooks/fetching/campaigns/useInvalidateCampaigns';
import { campaignClient } from '@/services/campaing.service';
import { DEFAULT_INFOBIP_SENDER } from '@/services/store.service';
import { uploadCampaignArt } from '@/services/upload.service';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import toast from 'react-hot-toast';
import {
  buildQuickPayload,
  quickContent,
  type QuickCampaignValues,
  type QuickSource,
} from './quick-campaign-domain';

/** La campaña más reciente de la tienda: de ella salen el texto y el arte. */
export function useLastStoreCampaign(storeId: string, enabled: boolean) {
  return useQuery({
    queryKey: campaignListKeys.quickLast(storeId),
    queryFn: () => campaignClient.getFilteredCampaigns({ storeId, limit: 1, page: 1 }),
    enabled: enabled && !!storeId,
    select: (d: any): QuickSource | null => d?.data?.[0] ?? null,
  });
}

/**
 * Lo que va a salir con lo elegido hasta ahora: texto con las fechas nuevas y arte (el nuevo
 * o el de la última campaña). Se observa en los hijos que lo pintan, no en el diálogo.
 */
export function useQuickDraft(last: QuickSource | null) {
  const { control } = useFormContext<QuickCampaignValues>();
  const values = useWatch({ control }) as QuickCampaignValues;
  return useMemo(
    () => ({
      values,
      content: quickContent(last, values),
      image: (values.image ?? last?.image ?? null) as File | string | null,
    }),
    [last, values]
  );
}

export function useCreateQuickCampaign({
  storeId,
  provider,
  phoneNumber,
  totalAudience,
  onCreated,
}: {
  storeId: string;
  provider: string;
  phoneNumber: string;
  totalAudience: number;
  onCreated: () => void;
}) {
  const invalidateCampaigns = useInvalidateCampaigns();

  return useMutation({
    mutationFn: async ({
      last,
      values,
    }: {
      last: QuickSource | null;
      values: QuickCampaignValues;
    }) => {
      const art = values.image ? await uploadCampaignArt(values.image) : null;
      const payload = buildQuickPayload({
        last,
        values,
        art,
        totalAudience,
        provider,
        sourceTn: phoneNumber || DEFAULT_INFOBIP_SENDER,
      });
      return campaignClient.createCampaign(payload as any, storeId);
    },
    onSuccess: (_campaign, { last, values }) => {
      invalidateCampaigns(storeId);
      toast.success(
        values.image || last?.image
          ? '¡Campaña creada! 🚀 Los productos del arte se cargan solos; te avisamos en la campana.'
          : '¡Campaña creada! 🚀'
      );
      onCreated();
    },
    onError: (e: any) => {
      toast.error(e?.response?.data?.error || e?.message || 'Error al crear. Intenta de nuevo.');
    },
  });
}
