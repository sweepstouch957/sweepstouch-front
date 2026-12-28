import { customersKey } from '@/components/application-ui/tables/customers/use-customers-directory';
import type { ParsedCustomer } from '@/components/shared/ExcelCustomerDropzone';
import { customerClient } from '@/services/customerService';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import toast from 'react-hot-toast';

/**
 * Importación de clientes por lotes. Siempre refresca el directorio al terminar — también
 * cuando se corta a la mitad, porque los lotes anteriores ya quedaron guardados.
 */
export function useImportCustomers(storeId: string) {
  const qc = useQueryClient();
  // Avance real por lote enviado (no es dato de servidor: es estado de la subida en curso).
  const [progress, setProgress] = useState(0);

  const mutation = useMutation({
    mutationFn: (customers: ParsedCustomer[]) =>
      customerClient.importCustomers(storeId, customers, (current, total) =>
        setProgress(Math.round((current / total) * 100))
      ),
    onMutate: () => setProgress(0),
    onSuccess: (res) => {
      const saved = res.inserted + res.updated;
      if (res.interrupted) {
        toast.error(
          `La importación se cortó: entraron ${saved.toLocaleString('es-US')} y faltaron ${res.interrupted.pending.toLocaleString('es-US')} filas.`
        );
      } else if (saved > 0) {
        toast.success(`Importación terminada: ${saved.toLocaleString('es-US')} clientes procesados.`);
      } else if (res.failed > 0) {
        toast.error('Ninguna fila se pudo importar. Revisa el detalle de errores.');
      }
    },
    onError: () => toast.error('No se pudo importar. Revisa la conexión e inténtalo de nuevo.'),
    onSettled: () => qc.invalidateQueries({ queryKey: customersKey(storeId) }),
  });

  return {
    importCustomers: mutation.mutate,
    progress,
    results: mutation.data ?? null,
    loading: mutation.isPending,
    reset: mutation.reset,
  };
}
