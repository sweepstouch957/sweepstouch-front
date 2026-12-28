import { customersKey } from '@/components/application-ui/tables/customers/use-customers-directory';
import {
  customerClient,
  type PhoneAuditEstimate,
  type PhoneAuditJob,
  type PhoneAuditScope,
} from '@/services/customerService';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import toast from 'react-hot-toast';

const errorText = (e: unknown, fallback: string): string =>
  (e as { response?: { data?: { error?: string } } })?.response?.data?.error || fallback;

/**
 * Depuración sin campaña (consulta paga a la operadora). El job corre en el servidor: esta
 * pantalla sólo lo arranca, lo sigue y lo puede detener. Cerrarla no lo interrumpe.
 */
export function usePhoneAudit(storeId: string, scope: PhoneAuditScope) {
  const qc = useQueryClient();

  // Cuántos son y cuánto cuesta (consulta a nuestra base, gratis). Es el precio que se acepta
  // con el botón, así que nunca sale de cache: cada alcance se calcula de nuevo.
  const estimate = useQuery({
    queryKey: ['phone-audit-estimate', storeId, scope],
    queryFn: () =>
      customerClient.auditPhones({ storeId, dryRun: true, scope }) as Promise<PhoneAuditEstimate>,
    staleTime: 0,
    gcTime: 0,
    retry: false,
  });

  const start = useMutation({
    mutationFn: () => customerClient.auditPhones({ storeId, dryRun: false, scope }),
    onError: (e) => toast.error(errorText(e, 'No se pudo iniciar la validación')),
  });
  // El job recién creado, o el que ya corría si el backend rechazó arrancar otro.
  const startedJob: PhoneAuditJob | null =
    (start.data && 'job' in start.data ? start.data.job : null) ??
    (start.error as { response?: { data?: { job?: PhoneAuditJob } } } | null)?.response?.data?.job ??
    null;
  const knownJob = startedJob ?? estimate.data?.running ?? null;

  // Mientras corre: progreso cada 2,5 s.
  const status = useQuery({
    queryKey: ['phone-audit', storeId],
    queryFn: () => customerClient.phoneAuditStatus(storeId),
    enabled: Boolean(knownJob),
    refetchInterval: (q) => (q.state.data?.job?.status === 'running' ? 2500 : false),
    gcTime: 0, // al reabrir no debe aparecer el resultado de una corrida anterior
  });

  const job = status.data?.job ?? knownJob;
  const running = job?.status === 'running';

  // Al terminar (o detenerse) cambian los activos de la tienda: se refresca el directorio.
  const finished = Boolean(job) && !running;
  useEffect(() => {
    if (finished) qc.invalidateQueries({ queryKey: customersKey(storeId) });
  }, [finished, qc, storeId]);

  const cancel = useMutation({
    mutationFn: () => customerClient.cancelPhoneAudit(storeId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['phone-audit', storeId] }),
    onError: () => toast.error('No se pudo detener la validación'),
  });

  return {
    estimate: estimate.data ?? null,
    estimating: estimate.isFetching,
    estimateError: estimate.isError
      ? errorText(estimate.error, 'No se pudo calcular cuántos números hay que validar.')
      : null,
    retryEstimate: () => void estimate.refetch(),
    job,
    running,
    start: () => start.mutate(),
    starting: start.isPending,
    cancel: () => cancel.mutate(),
    cancelling: cancel.isPending,
  };
}
