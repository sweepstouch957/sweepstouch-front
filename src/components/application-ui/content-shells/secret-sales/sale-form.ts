import type { CreateSecretSaleDto, SecretSale } from '@/services/secret-sale.service';
import { addDays, formatISO } from 'date-fns';
import { z } from 'zod';

/** Lo que el formulario entrega al guardar; la tienda la pone la pantalla. */
export type SaleFormValues = Omit<CreateSecretSaleDto, 'storeId'>;

const dateField = (message: string) => z.date({ errorMap: () => ({ message }) });

/** Reglas del formulario: título y volante obligatorios, y vencer después de empezar. */
export const saleSchema = z
  .object({
    title: z.string().min(1, 'Escribe un título'),
    description: z.string(),
    flyerImage: z.string().min(1, 'Sube el volante antes de guardar'),
    startDate: dateField('Elige la fecha de inicio'),
    endDate: dateField('Elige la fecha de vencimiento'),
  })
  .superRefine((values, ctx) => {
    if (!(values.endDate > values.startDate)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['endDate'],
        message: 'El vencimiento tiene que ser después del inicio',
      });
    }
  });

export type SaleFormFields = z.infer<typeof saleSchema>;

export function saleDefaults(editing: SecretSale | null, now = new Date()): SaleFormFields {
  return {
    title: editing?.title ?? '',
    description: editing?.description ?? '',
    flyerImage: editing?.flyerImage ?? '',
    startDate: editing ? new Date(editing.startDate) : now,
    // Una semana: es lo que dura un volante de supermercado. Se puede cambiar.
    endDate: editing ? new Date(editing.endDate) : addDays(now, 7),
  };
}

/** Cuerpo que espera el backend: textos sin espacios sobrantes y fechas en ISO. */
export function toSalePayload(values: SaleFormFields): SaleFormValues {
  return {
    title: values.title.trim(),
    description: values.description.trim(),
    flyerImage: values.flyerImage,
    startDate: formatISO(values.startDate),
    endDate: formatISO(values.endDate),
  };
}
