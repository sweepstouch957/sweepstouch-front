import { sweepstakesClient } from '@/services/sweepstakes.service';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';

const isNotFound = (e: any) => e?.response?.status === 404;

/**
 * Sorteo activo de una tienda + cambio de sorteo.
 *
 * El backend contesta 404 cuando la tienda no tiene sorteo: eso es "vacío".
 * Cualquier otro fallo (500, red) es un error de carga y NO debe ofrecer
 * "Asignar": se sumaría un segundo sorteo al que ya tiene.
 */
export function useActiveSweepstake(storeId: string) {
  const queryClient = useQueryClient();
  const queryKey = ['active-sweepstake', storeId];

  const query = useQuery({
    queryKey,
    queryFn: () => sweepstakesClient.getSweepstakeByStoreId(storeId, true),
    enabled: !!storeId,
    retry: (failures, e) => !isNotFound(e) && failures < 2,
  });

  const sweepstake = query.isError ? undefined : query.data;
  const currentId = sweepstake?._id || sweepstake?.id || '';

  const reassign = useMutation({
    mutationFn: (newId: string) => sweepstakesClient.reasignSweepstake(currentId, storeId, newId),
    onSuccess: () => {
      toast.success(currentId ? 'Sorteo cambiado' : 'Sorteo asignado');
      return queryClient.invalidateQueries({ queryKey });
    },
    onError: (e: any) => toast.error(e?.response?.data?.error || 'No se pudo cambiar el sorteo'),
  });

  return {
    sweepstake,
    currentId,
    isLoading: query.isLoading,
    /** Fallo real de carga (no "sin sorteo"). */
    loadFailed: query.isError && !isNotFound(query.error),
    retry: query.refetch,
    isRetrying: query.isFetching,
    reassign,
  };
}
