import { customersKey } from '@/components/application-ui/tables/customers/use-customers-directory';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

export type DryRunStep = 'form' | 'preview' | 'done';

type Options<TResult> = {
  storeId: string;
  /** La misma llamada para las dos fases: `dryRun: true` sólo cuenta, `false` aplica. */
  run: (dryRun: boolean) => Promise<TResult>;
  previewError: string;
  applyError: string;
};

const errorText = (e: unknown, fallback: string): string =>
  (e as { response?: { data?: { error?: string } } })?.response?.data?.error || fallback;

/**
 * Flujo común de las herramientas de mantenimiento del directorio:
 * vista previa (dryRun) → confirmar → resultado. Al aplicar refresca el directorio.
 *
 * El diálogo que lo usa se monta sólo mientras está abierto, así que no hay nada que
 * resetear al cerrar: cada apertura empieza en `form`.
 */
export function useDryRunFlow<TResult>({ storeId, run, previewError, applyError }: Options<TResult>) {
  const qc = useQueryClient();
  const [step, setStep] = useState<DryRunStep>('form');

  const preview = useMutation({
    mutationFn: () => run(true),
    onSuccess: () => setStep('preview'),
  });
  const apply = useMutation({
    mutationFn: () => run(false),
    onSuccess: () => {
      setStep('done');
      qc.invalidateQueries({ queryKey: customersKey(storeId) });
    },
  });

  const error = preview.isError
    ? errorText(preview.error, previewError)
    : apply.isError
      ? errorText(apply.error, applyError)
      : null;

  return {
    step,
    previewResult: preview.data ?? null,
    execResult: apply.data ?? null,
    loading: preview.isPending || apply.isPending,
    error,
    runPreview: () => {
      apply.reset();
      preview.mutate();
    },
    execute: () => apply.mutate(),
    back: () => {
      preview.reset();
      apply.reset();
      setStep('form');
    },
  };
}
