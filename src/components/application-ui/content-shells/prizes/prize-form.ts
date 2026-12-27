import type { Prize } from '@/services/sweepstakes.service';
import { z } from 'zod';

export const prizeSchema = z.object({
  name: z.string().trim().min(1, 'Escribe el nombre del premio'),
  description: z.string(),
  // Texto y no número: el campo vacío es «sin valor», que no es lo mismo que cero.
  value: z
    .string()
    .refine((v) => v === '' || Number(v) >= 0, 'Escribe un número, por ejemplo 150'),
  details: z.string(),
});

export type PrizeFormValues = z.infer<typeof prizeSchema>;

export const PRIZE_DEFAULTS: PrizeFormValues = { name: '', description: '', value: '', details: '' };

/** Cuerpo que espera el backend: sin valor o sin foto, el campo no se manda. */
export function toPrizePayload(values: PrizeFormValues, imageUrl: string): Prize {
  return {
    name: values.name.trim(),
    description: values.description,
    value: values.value === '' ? undefined : Number(values.value),
    image: imageUrl || undefined,
    details: values.details,
  };
}
