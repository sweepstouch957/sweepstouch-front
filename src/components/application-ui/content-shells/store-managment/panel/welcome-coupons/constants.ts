import type { WelcomeCouponConfig } from '@/services/sweepstakes.service';
import dayjs from 'dayjs';
import { z } from 'zod';

/** Imagen de un formulario: la URL ya guardada y, si se eligió otra, el archivo por subir. */
const imageSchema = z.object({
  url: z.string(),
  file: z.custom<File | null>(),
});

/** Día que muestra el selector para un valor guardado (fecha sola o instante ISO). */
const pickerDay = (value: string) => dayjs(value).format('YYYY-MM-DD');

export const welcomeCouponSchema = z
  .object({
    title: z.string(),
    discountPercentage: z.string(),
    welcomeMessage: z.string(),
    validFrom: z.string(),
    validUntil: z.string(),
    minPurchaseAmount: z.string(),
    terms: z.string(),
    image: imageSchema,
  })
  .superRefine((v, ctx) => {
    if (!v.welcomeMessage.trim() && !v.image.url && !v.image.file) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['welcomeMessage'],
        message: 'Escribe el mensaje o sube una imagen: el cupón no puede ir vacío.',
      });
    }
    if (v.validFrom && v.validUntil && pickerDay(v.validUntil) < pickerDay(v.validFrom)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['validUntil'],
        message: 'No puede ser anterior a "Válido desde".',
      });
    }
  });

export type WelcomeCouponFormValues = z.infer<typeof welcomeCouponSchema>;

/** Fecha guardada → `YYYY-MM-DD`, que es como la espera el formulario. */
const toDateInput = (value?: string) => (value ? new Date(value).toISOString().split('T')[0] : '');

export const toFormValues = (config?: WelcomeCouponConfig | null): WelcomeCouponFormValues => ({
  title: config?.title || '',
  discountPercentage: config?.discountPercentage || '',
  welcomeMessage: config?.welcomeMessage || '',
  validFrom: toDateInput(config?.validFrom),
  validUntil: toDateInput(config?.validUntil),
  minPurchaseAmount: config?.minPurchaseAmount || '',
  terms: config?.terms || '',
  image: { url: config?.welcomeImageUrl || '', file: null },
});
