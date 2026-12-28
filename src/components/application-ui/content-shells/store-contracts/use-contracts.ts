'use client';

import {
  deleteContractApi,
  getContracts,
  getContractStats,
  patchContract,
  type ContractStatus,
} from '@/services/store.service';
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { PAGE_SIZE, type StatusFilter } from './constants';

/** La lista y los contadores cambian juntos: mover o borrar un contrato toca los dos. */
function invalidateContracts(qc: QueryClient) {
  void qc.invalidateQueries({ queryKey: ['contracts'] });
  void qc.invalidateQueries({ queryKey: ['contract-stats'] });
}

/** Cuántos contratos hay en total y en cada estado. */
export function useContractStats() {
  return useQuery({
    queryKey: ['contract-stats'],
    queryFn: getContractStats,
    staleTime: 30_000,
  });
}

/** Una página de contratos; la búsqueda y el filtro de estado los resuelve el servidor. */
export function useContracts({
  page,
  search,
  status,
}: {
  page: number;
  search: string;
  status: StatusFilter;
}) {
  return useQuery({
    queryKey: ['contracts', page, search, status],
    queryFn: () => getContracts({ page, limit: PAGE_SIZE, search, status }),
    staleTime: 15_000,
    // Al buscar o cambiar de página se queda la lista anterior en vez de parpadear.
    placeholderData: keepPreviousData,
  });
}

/** Pasa un contrato a otro estado (pendiente, por firmar, firmado o cancelado). */
export function useChangeContractStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: ContractStatus }) =>
      patchContract(id, { status }),
    onSuccess: () => {
      toast.success('Estado actualizado');
      invalidateContracts(qc);
    },
    onError: () => toast.error('No se pudo cambiar el estado. Inténtalo de nuevo.'),
  });
}

/**
 * Borra un contrato. Si falla no hay toast: el error lo muestra el diálogo de
 * confirmación, que queda abierto para reintentar.
 */
export function useDeleteContract() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      try {
        await deleteContractApi(id);
      } catch {
        throw new Error('No se pudo borrar el contrato. Inténtalo de nuevo.');
      }
    },
    onSuccess: () => {
      toast.success('Contrato borrado');
      invalidateContracts(qc);
    },
  });
}
