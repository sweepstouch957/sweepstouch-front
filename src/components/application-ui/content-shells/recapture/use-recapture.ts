'use client';

import { campaignClient } from '@/services/campaing.service';
import { recaptureService } from '@/services/recapture.service';
import { shortLinkService } from '@/services/short-link.service';
import { uploadCampaignArt } from '@/services/upload.service';
import { apiErrorMessage } from '@/utils/api-error';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { buildRecaptureCampaign, type CampaignFormValues } from './campaign-form';
import { milesToKm, numbersOf } from './recapture-model';

/** Tiendas inactivas con sus tiendas activas cercanas, para un radio en millas. */
export function useRecapture(radiusMi: number) {
  return useQuery({
    queryKey: ['recapture', radiusMi],
    queryFn: () => recaptureService.get(milesToKm(radiusMi)),
    staleTime: 5 * 60_000,
    // Al cambiar el radio se queda lo anterior en pantalla en vez de parpadear.
    placeholderData: (prev) => prev,
  });
}

/** Para refrescar la pantalla después de cualquier cambio. */
export function useRefreshRecapture() {
  const qc = useQueryClient();
  return () => void qc.invalidateQueries({ queryKey: ['recapture'] });
}

/** El link corto de la tienda activa, que va dentro del mensaje. */
export function useStoreShortLink(slug: string) {
  return useQuery({
    queryKey: ['recapture-link', slug],
    queryFn: () => shortLinkService.forStore(slug),
    staleTime: Infinity,
    retry: 1,
  });
}

type Pair = { sourceId: string; targetId: string };

/** Agenda la campaña que invita a los números de la tienda inactiva a la activa. */
export function useScheduleRecapture({ sourceId, targetId }: Pair, onDone: () => void) {
  return useMutation({
    mutationFn: async ({ values, image }: { values: CampaignFormValues; image: File | null }) => {
      // Con imagen sale como MMS. Sólo la copia liviana: no es un flyer del que leer productos.
      const art = image ? await uploadCampaignArt(image) : null;
      return campaignClient.createCampaign(
        buildRecaptureCampaign(values, targetId, art) as any,
        sourceId
      );
    },
    onSuccess: () => {
      toast.success('Invitación agendada');
      onDone();
    },
    onError: (e: any) =>
      toast.error(
        apiErrorMessage(e, e?.message || 'No se pudo agendar la invitación. Inténtalo de nuevo.')
      ),
  });
}

/** Pasa a la tienda activa los números de la inactiva que todavía no tiene, sin mensaje. */
export function useAddToStore(
  { sourceId, targetId }: Pair,
  targetName: string,
  onDone: () => void
) {
  return useMutation({
    mutationFn: (direct: boolean) => recaptureService.add(sourceId, targetId, direct),
    onSuccess: (added) => {
      toast.success(`Listo: ${numbersOf(added)} ahora son de ${targetName}`);
      onDone();
    },
    onError: (e) => toast.error(apiErrorMessage(e, 'No se pudieron pasar. Inténtalo de nuevo.')),
  });
}

/** Saca de la tienda activa lo que se le pasó sin mensaje. */
export function useUndoAdd(onDone: () => void) {
  return useMutation({
    mutationFn: ({ sourceId, targetId }: Pair) => recaptureService.undo(sourceId, targetId),
    onSuccess: (undone) => {
      toast.success(`Se quitaron ${numbersOf(undone)}`);
      onDone();
    },
    onError: (e) => toast.error(apiErrorMessage(e, 'No se pudieron quitar. Inténtalo de nuevo.')),
  });
}
