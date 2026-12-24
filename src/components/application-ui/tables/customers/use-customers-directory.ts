import { customerClient } from '@/services/customerService';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { exportCustomersPdf, type ExportKind } from './customers-export';

/** Raíz de las keys del directorio: invalidarla refresca la lista y sus KPIs. */
export const customersKey = (storeId: string) => ['customers', storeId] as const;

const bulkPreviewKey = (storeId: string) => ['customers-deactivate-preview', storeId] as const;

export type BulkDeactivateOptions = { before?: string; keepSweepstouch: boolean };

/** Lista paginada del directorio de la tienda (con búsqueda en servidor). */
export function useCustomersList(storeId: string, page: number, limit: number, search: string) {
  return useQuery({
    queryKey: [...customersKey(storeId), { page, limit, search }],
    queryFn: () => customerClient.getCustomersByStore(storeId, page, limit, search || undefined),
    staleTime: 1000 * 60,
    placeholderData: keepPreviousData,
  });
}

/**
 * Activa/inactiva un número desde la fila. `active` es global: aplica en TODAS las tiendas
 * del número. Sin toast de error: quien la llama (el diálogo de confirmación) lo muestra.
 */
export function useToggleCustomerActive(storeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ phoneNumber, active }: { phoneNumber: string; active: boolean }) =>
      customerClient.setCustomerActiveByPhone(phoneNumber, active),
    onSuccess: (_data, { active }) =>
      toast.success(
        active ? 'Número activado en todas sus tiendas' : 'Número inactivado en todas sus tiendas'
      ),
    onSettled: () => qc.invalidateQueries({ queryKey: customersKey(storeId) }),
  });
}

/** Cuántos se inactivarían con esas opciones (dryRun). Sólo corre con el diálogo abierto. */
export function useBulkDeactivatePreview(
  storeId: string,
  opts: BulkDeactivateOptions,
  enabled: boolean
) {
  return useQuery({
    queryKey: [...bulkPreviewKey(storeId), opts.before ?? '', opts.keepSweepstouch],
    queryFn: () => customerClient.deactivateCustomersBulk(storeId, { ...opts, dryRun: true }),
    enabled,
    // Es el número que se confirma antes de inactivar: nunca de cache.
    staleTime: 0,
    gcTime: 0,
  });
}

/** Inactiva en bloque. Al terminar se tira la vista previa: ya no describe la base. */
export function useBulkDeactivate(storeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (opts: BulkDeactivateOptions) =>
      customerClient.deactivateCustomersBulk(storeId, { ...opts, dryRun: false }),
    onSuccess: (res) => {
      toast.success(`${(res.deactivated ?? 0).toLocaleString('es-US')} clientes inactivados`);
      qc.removeQueries({ queryKey: bulkPreviewKey(storeId) });
      qc.invalidateQueries({ queryKey: customersKey(storeId) });
    },
    onError: () => toast.error('No se pudo inactivar. Inténtalo de nuevo.'),
  });
}

/** Genera y descarga el PDF de teléfonos (base completa o parcial). */
export function useCustomersExport(storeId: string, storeName?: string) {
  return useMutation({
    mutationFn: (kind: ExportKind) => exportCustomersPdf(kind, storeId, storeName),
    onError: () => toast.error('No se pudo generar el PDF. Inténtalo de nuevo.'),
  });
}
