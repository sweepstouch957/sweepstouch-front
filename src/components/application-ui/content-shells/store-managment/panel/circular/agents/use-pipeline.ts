'use client';

/** Bitácora de los robots y auditoría por página. La bitácora en sí (usePipeline) y su
 *  sincronía con el resto viven en ../hooks: también las usa la pestaña Circular. */
import { circularService, type Circular } from '@/services/circular';
import { useMutation, useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { usePipeline, useStoreCirculars } from '../hooks';
import { circularKeys } from '../query-keys';
import { lastStepAt } from './utils';

/** El circular sobre el que trabajan los robots ahora y su bitácora. */
export function useActivePipeline(storeSlug: string) {
  const { top, flyers, isLoading } = useStoreCirculars(storeSlug);
  // Los robots pueden estar sobre el circular semanal O sobre el flyer de campaña (p. ej.
  // "Completar marca/tamaño" relee el flyer). Se miran los dos y se muestra el que trabaja;
  // quieto, el que tuvo el último movimiento.
  const liveFlyer =
    flyers.find((f) => f.status === 'active') ||
    flyers.find((f) => f.status === 'scheduled') ||
    null;
  const pTop = usePipeline(top?._id);
  const pFlyer = usePipeline(liveFlyer?._id);
  const useFlyer =
    !!liveFlyer &&
    (pFlyer.data?.running ||
      (!pTop.data?.running && lastStepAt(pFlyer.data) > lastStepAt(pTop.data)));
  const pipeline = useFlyer ? pFlyer : pTop;
  return {
    circular: (useFlyer ? liveFlyer : top) as Circular | null,
    pipeline: pipeline.data ?? null,
    loading: isLoading || pipeline.isLoading,
  };
}

/** Auditoría por página: % de efectividad de la extracción y correcciones hechas. */
export function useCircularAudit(circular: Circular | null) {
  return useQuery({
    queryKey: circularKeys.audit(circular?._id),
    queryFn: () => circularService.getAudit(circular!._id),
    enabled: !!circular?._id && !!circular?.fileUrl,
    refetchInterval: (q) => (q.state.data?.running ? 4000 : false),
  });
}

export function useRerunAudit(circularId: string | undefined, refetch: () => unknown) {
  return useMutation({
    mutationFn: () => circularService.runAudit(circularId!),
    onSuccess: () => {
      toast.success('Vanessa está revisando página por página… el % aparece acá al terminar');
      setTimeout(() => refetch(), 1500);
    },
    onError: (e: any) => toast.error(e?.response?.data?.error || 'No se pudo auditar'),
  });
}
