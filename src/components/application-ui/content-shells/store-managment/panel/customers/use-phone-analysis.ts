import { customersKey } from '@/components/application-ui/tables/customers/use-customers-directory';
import { customerClient, type PhoneAnalysisClass } from '@/services/customerService';
import { useMutation, useQueryClient } from '@tanstack/react-query';

export type AnalysisParams = { windowDays: number; minFailures: number };

export const ALL_CLASSES: PhoneAnalysisClass[] = ['optout', 'invalid', 'recurrent', 'watch'];

const errorText = (e: unknown, fallback: string): string =>
  (e as { response?: { data?: { error?: string } } })?.response?.data?.error || fallback;

/**
 * Diagnóstico de números de una tienda. El análisis recorre los logs de entrega de toda la
 * ventana (pesado), así que corre a pedido — botón "Analizar" — y trae TODAS las clases de
 * una vez: los chips filtran en pantalla sin volver a consultar.
 */
export function usePhoneAnalysis(storeId: string) {
  const qc = useQueryClient();

  const preview = useMutation({
    mutationFn: (params: AnalysisParams) =>
      customerClient.analizarPhones({
        storeId,
        ...params,
        classes: ALL_CLASSES,
        pageSize: 500,
        dryRun: true,
      }),
  });

  // Quita de la tienda con los MISMOS parámetros del análisis que está a la vista
  // (cambiar los campos sin volver a analizar no cambia lo que se quita).
  const apply = useMutation({
    mutationFn: ({ params, classes }: { params: AnalysisParams; classes: PhoneAnalysisClass[] }) =>
      customerClient.analizarPhones({ storeId, ...params, classes, dryRun: false }),
    onSuccess: () => {
      // El análisis ya no describe la base: se descarta para que no se pueda volver a aplicar.
      preview.reset();
      qc.invalidateQueries({ queryKey: customersKey(storeId) });
    },
  });

  return {
    analyze: (params: AnalysisParams) => {
      apply.reset();
      preview.mutate(params);
    },
    remove: (classes: PhoneAnalysisClass[]) => {
      if (!preview.data) return Promise.resolve(undefined);
      // Los valores que el backend usó de verdad (los acota), no lo que quedó escrito en el form.
      const { windowDays, minFailures } = preview.data;
      return apply.mutateAsync({ params: { windowDays, minFailures }, classes });
    },
    result: preview.data ?? null,
    applied: apply.data ?? null,
    analyzing: preview.isPending,
    removing: apply.isPending,
    error: preview.isError ? errorText(preview.error, 'No se pudo analizar la base.') : null,
  };
}
