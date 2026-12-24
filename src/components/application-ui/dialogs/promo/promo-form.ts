import type { Promo, PromoPayload } from '@/services/promo.service';
import { addDays, endOfDay, formatISO, parseISO, startOfDay } from 'date-fns';
import { z } from 'zod';

/** Días que dura un anuncio nuevo si no se toca la fecha de fin. */
const DEFAULT_DURATION_DAYS = 7;

const dateField = () => z.date({ errorMap: () => ({ message: 'Elige una fecha válida' }) });

/**
 * Reglas del formulario de anuncio.
 * `pickTarget`: el anuncio se crea desde el listado general, así que hay que
 * elegir a quién va (un sorteo si es genérico, una tienda si es personalizado).
 */
export const buildPromoSchema = ({ pickTarget }: { pickTarget: boolean }) =>
  z
    .object({
      title: z.string(),
      imageMobile: z.string(),
      imageDesktop: z.string(),
      link: z.string(),
      type: z.enum(['tablet', 'app', 'kiosk']),
      category: z.enum(['generic', 'custom']),
      sweepstakeId: z.string(),
      storeId: z.string(),
      startDate: dateField(),
      endDate: dateField(),
    })
    .superRefine((v, ctx) => {
      const issue = (path: string, message: string) =>
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: [path], message });

      if (pickTarget && v.category === 'generic' && !v.sweepstakeId) issue('sweepstakeId', 'Elige el sorteo');
      if (pickTarget && v.category === 'custom' && !v.storeId) issue('storeId', 'Elige la tienda');
      if (!v.imageMobile) issue('imageMobile', 'Debes subir una imagen o un video');
      if (v.endDate < v.startDate) issue('endDate', 'La fecha de fin es anterior a la de inicio');
    });

export type PromoFormValues = z.infer<ReturnType<typeof buildPromoSchema>>;

/** El listado entrega tienda y sorteo como id o como objeto poblado. */
const refId = (ref: unknown): string =>
  typeof ref === 'string' ? ref : ((ref as { _id?: string } | null | undefined)?._id ?? '');

export function promoDefaults(promo: Promo | undefined, storeId?: string): PromoFormValues {
  if (promo) {
    return {
      title: promo.title || '',
      imageMobile: promo.imageMobile || '',
      imageDesktop: promo.imageDesktop || '',
      link: promo.link || '',
      type: (promo.type as PromoFormValues['type']) || 'tablet',
      category: promo.category || 'custom',
      sweepstakeId: refId(promo.sweepstakeId),
      storeId: refId(promo.storeId),
      startDate: promo.startDate ? parseISO(promo.startDate) : new Date(),
      endDate: promo.endDate ? parseISO(promo.endDate) : new Date(),
    };
  }
  // Antes inicio y fin nacían en el mismo instante: el anuncio terminaba al crearse
  // y la tablet (que pide fin >= ahora) nunca lo mostraba.
  const today = new Date();
  return {
    title: '',
    imageMobile: '',
    imageDesktop: '',
    link: '',
    type: 'tablet',
    category: storeId ? 'custom' : 'generic',
    sweepstakeId: '',
    storeId: storeId || '',
    startDate: startOfDay(today),
    endDate: endOfDay(addDays(today, DEFAULT_DURATION_DAYS)),
  };
}

/** Cuerpo que espera el backend: el formulario tal cual, con las fechas en ISO. */
// ponytail: con strict:false zod infiere los campos como opcionales; el schema ya los exige.
export const toPromoPayload = (values: PromoFormValues): PromoPayload =>
  ({
    ...values,
    startDate: formatISO(values.startDate),
    endDate: formatISO(values.endDate),
  }) as PromoPayload;
