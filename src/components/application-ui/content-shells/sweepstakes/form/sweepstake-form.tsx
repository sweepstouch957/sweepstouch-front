'use client';

import { useUnsavedChanges } from '@/hooks/use-unsaved-changes';
import { uploadCampaignImage } from '@/services/upload.service';
import { zodResolver } from '@hookform/resolvers/zod';
import { Box, Button, Typography } from '@mui/material';
import { useEffect, useRef, useState } from 'react';
import { FormProvider, useForm, type FieldErrors } from 'react-hook-form';
import toast from 'react-hot-toast';
import { kitButton, PanelCard, panelDivider } from '../../store-managment/panel-kit';
import {
  EMPTY_FORM,
  formSchema,
  STEPS,
  toPayload,
  type SweepstakeFormValues,
  type SweepstakePayload,
} from './form-model';
import FormSummary from './form-summary';
import StepData from './step-data';
import StepEntry from './step-entry';
import StepImages from './step-images';
import StepPrizes, { useSelectedPrizes } from './step-prizes';
import StepTabs from './step-tabs';

type Props = {
  mode: 'create' | 'edit';
  /** Se monta con los datos ya cargados; si el servidor trae otros, el formulario se actualiza. */
  initialValues?: SweepstakeFormValues;
  /** Si falla, quien guarda avisa y el formulario se queda como estaba. */
  onSubmit: (values: SweepstakePayload) => Promise<unknown>;
};

/** Crear o editar un sorteo en cuatro pasos cortos, con un resumen siempre al lado. */
export default function SweepstakeForm({ mode, initialValues = EMPTY_FORM, onSubmit }: Props) {
  const form = useForm<SweepstakeFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: initialValues,
  });
  const { errors, isDirty, isSubmitting } = form.formState;
  const [step, setStep] = useState(0);
  const [seen, setSeen] = useState(mode === 'edit' ? STEPS.length : 0);
  const top = useRef<HTMLDivElement>(null);
  const movedAt = useRef(0);
  const { selected: prizes } = useSelectedPrizes(form.watch('prizeIds'));

  useUnsavedChanges(isDirty && !isSubmitting);

  // Desde que el paso ya está dibujado: en un teléfono lento, dibujarlo tarda más que un doble clic.
  useEffect(() => {
    movedAt.current = Date.now();
  }, [step]);

  const { reset } = form;
  const saved = JSON.stringify(initialValues);
  useEffect(() => reset(JSON.parse(saved)), [reset, saved]);

  const go = (next: number) => {
    setStep(next);
    setSeen((s) => Math.max(s, next));
    top.current?.scrollIntoView?.({ block: 'start' });
  };

  const next = async () => {
    const { fields } = STEPS[step];
    if (!fields.length || (await form.trigger(fields, { shouldFocus: true }))) go(step + 1);
  };

  const save = async (values: SweepstakeFormValues) => {
    let { image } = values;
    if (image instanceof File) {
      try {
        image = (await uploadCampaignImage(image, 'campaigns')).url;
      } catch {
        toast.error('No se pudo subir la imagen principal. Inténtalo otra vez.');
        return;
      }
      // Ya subida: si guardar falla y se reintenta, no se sube dos veces.
      form.setValue('image', image);
    }
    try {
      await onSubmit(toPayload(values, image || ''));
      if (mode === 'edit') reset({ ...values, image });
    } catch {
      // El aviso lo da la mutación; aquí sólo se conserva lo escrito.
    }
  };

  const failed = (i: number, found: FieldErrors<SweepstakeFormValues> = errors) =>
    STEPS[i].fields.some((f) => found[f]);

  const goToError = (found: FieldErrors<SweepstakeFormValues>) => {
    const index = STEPS.findIndex((_, i) => failed(i, found));
    if (index >= 0) go(index);
    toast.error('Falta algo: revisa lo marcado en rojo.');
  };

  const last = step === STEPS.length - 1;
  const { title, hint, key } = STEPS[step];

  return (
    <FormProvider {...form}>
      <Box
        component="form"
        noValidate
        ref={top}
        // Enter en un campo de texto no guarda a medio llenar: avanza al paso siguiente.
        onSubmit={(e: React.FormEvent) => {
          if (mode === 'create' && !last) {
            e.preventDefault();
            void next();
            return;
          }
          // Doble clic en «Siguiente»: el segundo caería en «Crear sorteo», que sale ahí mismo.
          if (mode === 'create' && Date.now() - movedAt.current < 600) {
            e.preventDefault();
            return;
          }
          void form.handleSubmit(save, goToError)(e);
        }}
        sx={{
          scrollMarginTop: 80,
          display: 'grid',
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) 320px' },
          gap: 2,
          alignItems: 'start',
        }}
      >
        <Box sx={{ display: 'grid', gap: 1.5, minWidth: 0 }}>
          <StepTabs
            current={step}
            done={(i) => i < seen && !failed(i) && (STEPS[i].key !== 'images' || !!form.getValues('image'))}
            failed={(i) => failed(i)}
            // Hacia atrás siempre; hacia adelante sólo lo ya visto, para no saltarse nada.
            onSelect={(i) => (i <= seen ? go(i) : void next())}
          />
          <PanelCard aria-label={title}>
            <Box sx={{ px: 2.25, pt: 2 }}>
              <Typography
                component="h2"
                sx={{ m: 0, fontSize: 16, fontWeight: 700 }}
              >
                {title}
              </Typography>
              <Typography sx={{ mt: 0.25, fontSize: 13, color: 'text.secondary' }}>{hint}</Typography>
            </Box>
            <Box sx={{ p: 2.25, display: 'grid', gap: 2.75, '& > *': { minWidth: 0 } }}>
              {key === 'data' && <StepData mode={mode} />}
              {key === 'prizes' && <StepPrizes />}
              {key === 'entry' && <StepEntry />}
              {key === 'images' && <StepImages prizes={prizes} />}
            </Box>
            <Box
              sx={{
                px: 2.25,
                py: 1.5,
                display: 'flex',
                flexWrap: 'wrap',
                gap: 1,
                borderTop: (t) => `1px solid ${panelDivider(t)}`,
                '& > button': { flex: { xs: '1 1 0', sm: '0 0 auto' }, minHeight: 44 },
              }}
            >
              {step > 0 && (
                <Button
                  onClick={() => go(step - 1)}
                  sx={kitButton.outline}
                >
                  Atrás
                </Button>
              )}
              {mode === 'edit' && !last && (
                <Button
                  onClick={() => go(step + 1)}
                  sx={kitButton.outline}
                >
                  Siguiente
                </Button>
              )}
              <Box sx={{ flex: '1 1 0', display: { xs: 'none', sm: 'block' } }} />
              {mode === 'edit' && isDirty && (
                <Button
                  onClick={() => reset(initialValues)}
                  disabled={isSubmitting}
                  sx={kitButton.outline}
                >
                  Deshacer cambios
                </Button>
              )}
              <Button
                type="submit"
                disabled={isSubmitting || (mode === 'edit' && !isDirty)}
                sx={kitButton.primary}
              >
                {isSubmitting
                  ? 'Guardando…'
                  : mode === 'edit'
                    ? 'Guardar cambios'
                    : last
                      ? 'Crear sorteo'
                      : 'Siguiente'}
              </Button>
            </Box>
          </PanelCard>
        </Box>
        {/* En el teléfono sólo al final, para revisar antes de crear: en cada paso sería puro scroll. */}
        <Box sx={{ display: { xs: last ? 'block' : 'none', lg: 'block' }, position: { lg: 'sticky' }, top: { lg: 88 } }}>
          <FormSummary prizes={prizes} />
        </Box>
      </Box>
    </FormProvider>
  );
}
