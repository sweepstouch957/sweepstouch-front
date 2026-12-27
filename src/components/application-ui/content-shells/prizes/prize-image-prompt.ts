import { prizesClient } from '@/services/sweepstakes.service';
import type { PrizeFormValues } from './prize-form';

export type PrizeColors = { main: string; secondary: string };

export const DEFAULT_COLORS: PrizeColors = { main: '#D4AF37', secondary: '#C1121F' };

/** Hasta cinco fotos de premios que ya existen, para que la nueva se les parezca. */
export async function prizeImageReferences(): Promise<string[]> {
  try {
    const prizes = await prizesClient.getPrizes();
    return prizes
      .filter((prize) => prize.image?.includes('res.cloudinary.com'))
      .slice(0, 5)
      .map((prize) => `${prize.name}: ${prize.image}`);
  } catch {
    return [];
  }
}

/** La instrucción para el generador de imágenes (en inglés: así responde mejor). */
export function prizeImagePrompt(
  values: PrizeFormValues,
  colors: PrizeColors,
  references: string[]
): string {
  const name = values.name.trim();
  const description = values.description.trim();
  const details = values.details.trim();

  return [
    'Create a polished product-style prize image for a sweepstakes platform.',
    'Generate the final image as a PNG with a transparent background and no backdrop, no scenery, no frame, no shadowed floor.',
    'Use premium retail product photography style, clean isolated composition, high contrast, no small unreadable text, no logos unless explicitly described.',
    references.length
      ? `Use these existing Cloudinary prize images as visual inspiration for product framing, lighting, retail giveaway style, and excitement, without copying their backgrounds exactly: ${references.join(' | ')}.`
      : '',
    `Use this two-color palette as the main visual identity: primary ${colors.main}, secondary ${colors.secondary}.`,
    name ? `Prize name: ${name}.` : '',
    description ? `Description: ${description}.` : '',
    details ? `Details: ${details}.` : '',
    values.value ? `Estimated value: ${values.value}.` : '',
    'The image should clearly communicate the prize and feel exciting for a giveaway campaign while keeping the background fully transparent.',
  ]
    .filter(Boolean)
    .join(' ');
}
