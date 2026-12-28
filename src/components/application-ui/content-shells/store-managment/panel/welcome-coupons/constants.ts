import type { WelcomeCouponConfig } from '@/services/sweepstakes.service';
import dayjs from 'dayjs';
import 'dayjs/locale/es';
import { z } from 'zod';

const NUMBER = /^\d+(?:[.,]\d+)?$/;

/**
 * El descuento y la compra mínima se guardan como texto, tal cual los ve el
 * cliente ("10%", "$80"). En el formulario se escribe sólo el número; un texto
 * libre de antes ("2x1", "$80 o más") se deja como está.
 */
export const fromPercent = (value = '') => value.trim().match(/^(\d+(?:[.,]\d+)?)\s*%$/)?.[1] ?? value;
export const toPercent = (value: string) => (NUMBER.test(value.trim()) ? `${value.trim()}%` : value.trim());
export const fromDollars = (value = '') => value.trim().match(/^\$\s*(\d+(?:[.,]\d+)?)$/)?.[1] ?? value;
export const toDollars = (value: string) => (NUMBER.test(value.trim()) ? `$${value.trim()}` : value.trim());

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
  discountPercentage: fromPercent(config?.discountPercentage),
  welcomeMessage: config?.welcomeMessage || '',
  validFrom: toDateInput(config?.validFrom),
  validUntil: toDateInput(config?.validUntil),
  minPurchaseAmount: fromDollars(config?.minPurchaseAmount),
  terms: config?.terms || '',
  image: { url: config?.welcomeImageUrl || '', file: null },
});

/** La línea de condiciones del cupón, como la lee el cliente: "En compras de $80 o más · hasta el 31 dic". */
export const couponConditions = ({
  minPurchaseAmount,
  validUntil,
}: Pick<WelcomeCouponFormValues, 'minPurchaseAmount' | 'validUntil'>): string => {
  const min = minPurchaseAmount.trim();
  const parts: string[] = [];
  if (min) parts.push(NUMBER.test(min) ? `En compras de $${min} o más` : `Compra mínima: ${min}`);
  if (validUntil && dayjs(validUntil).isValid()) {
    const day = dayjs(validUntil).locale('es').format('D MMM');
    parts.push(min ? `hasta el ${day}` : `Válido hasta el ${day}`);
  }
  return parts.join(' · ');
};
