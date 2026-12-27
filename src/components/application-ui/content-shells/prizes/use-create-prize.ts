import { routes } from '@/router/routes';
import { prizesClient } from '@/services/sweepstakes.service';
import { uploadCampaignImage } from '@/services/upload.service';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { toPrizePayload, type PrizeFormValues } from './prize-form';

type NewPrize = { values: PrizeFormValues; photo: File | null };

/** Sube la foto (si hay), crea el premio y vuelve a la lista. */
export function useCreatePrize() {
  const { push } = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ values, photo }: NewPrize) => {
      const imageUrl = photo ? (await uploadCampaignImage(photo, 'prizes')).url : '';
      return prizesClient.createPrize(toPrizePayload(values, imageUrl));
    },
    onSuccess: async () => {
      // La lista guarda sus datos 5 minutos y no se refresca al abrirla: sin esto el nuevo no sale.
      await queryClient.invalidateQueries({ queryKey: ['prizes'], refetchType: 'all' });
      toast.success('Premio creado');
      push(routes.admin.management.prizes.listing);
    },
    onError: () => {
      toast.error('No se pudo crear el premio. Revisa tu internet e inténtalo de nuevo.');
    },
  });
}
