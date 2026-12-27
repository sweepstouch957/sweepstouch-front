import { sweepstakesClient } from '@/services/sweepstakes.service';
import { routes } from '@/router/routes';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import type { SweepstakePayload } from './form/form-model';

/**
 * Crea el sorteo y, si es de evento, su tienda. Si la tienda falla el sorteo ya existe:
 * se avisa cómo agregarla a mano en vez de perder lo creado.
 */
export function useCreateSweepstake() {
  const { push } = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ eventStore, ...values }: SweepstakePayload) => {
      // El servidor llama `prize` a lo que el formulario llama `prizeIds`.
      const created = await sweepstakesClient.createSweepstake({ ...values, prize: values.prizeIds });
      const id = created.id || created._id;
      if (!eventStore?.create) return { id, eventStoreCreated: false };
      try {
        await sweepstakesClient.createEventStore(id, {
          name: eventStore.name?.trim() || values.name,
          address: eventStore.address,
          zipCode: eventStore.zipCode,
        });
        return { id, eventStoreCreated: true };
      } catch (e: any) {
        toast.error(
          `El sorteo se creó, pero la tienda del evento no (${
            e?.response?.data?.error || e?.message || 'error desconocido'
          }). Agrégala desde Eventos con «Agregar una tienda existente».`,
          { duration: 12000 }
        );
        return { id, eventStoreCreated: false };
      }
    },
    onSuccess: async ({ id, eventStoreCreated }) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['sweepstakes'] }),
        queryClient.invalidateQueries({ queryKey: ['paginated-sweepstakes'] }),
      ]);
      // Con tienda de evento va a Eventos: ahí están los links para configurar las tablets.
      if (eventStoreCreated) {
        await queryClient.invalidateQueries({ queryKey: ['event-stores'] });
        push(routes.admin.management.events.listing);
        return;
      }
      push(`/admin/management/sweepstakes/${id}/checklist`);
    },
    onError: () => toast.error('No se pudo crear el sorteo. Inténtalo otra vez.'),
  });
}
