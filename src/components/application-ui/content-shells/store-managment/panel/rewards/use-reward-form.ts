'use client';

import { useUnsavedChanges } from '@/hooks/use-unsaved-changes';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useId, useMemo } from 'react';
import { useForm, type FieldValues, type Resolver } from 'react-hook-form';
import type { ZodTypeAny } from 'zod';

interface Options<TValues extends FieldValues, TConfig> {
  schema: ZodTypeAny;
  /** Lo guardado. Sin dato todavía, el formulario arranca con sus valores por defecto. */
  config: TConfig | null | undefined;
  toValues: (config?: TConfig | null) => TValues;
  /** Guarda y devuelve lo ya guardado; el formulario se pone al día con eso. */
  onSubmit: (values: TValues) => Promise<TConfig>;
  /** Avisa a quien lo monta (las pestañas) si hay cambios sin guardar. */
  onDirtyChange?: (dirty: boolean) => void;
}

/**
 * Formulario de un programa de premios. Es dueño de su estado (react-hook-form):
 * cuando lo guardado se recarga —p. ej. al activar o pausar— sólo se actualizan
 * los campos que el usuario no tocó, así no se pierde lo escrito sin guardar.
 */
export function useRewardForm<TValues extends FieldValues, TConfig>({
  schema,
  config,
  toValues,
  onSubmit,
  onDirtyChange,
}: Options<TValues, TConfig>) {
  const formId = useId();
  const values = useMemo(() => toValues(config), [config, toValues]);
  const form = useForm<TValues>({
    resolver: zodResolver(schema) as Resolver<TValues>,
    values,
    resetOptions: { keepDirtyValues: true },
  });

  const { isDirty } = form.formState;
  useUnsavedChanges(isDirty);
  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  const submit = form.handleSubmit(async (formValues) => {
    try {
      form.reset(toValues(await onSubmit(formValues)));
    } catch {
      // El aviso del fallo lo da la mutation; el formulario conserva lo escrito.
    }
  });

  return { form, formId, isDirty, submit };
}
