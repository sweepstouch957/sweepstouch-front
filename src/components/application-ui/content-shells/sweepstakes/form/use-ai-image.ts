import type { Prize } from '@/services/sweepstakes.service';
import { fetchGeneratedImageBlob, generateImage } from '@/services/ai.service';
import { sweepstakesClient } from '@/services/sweepstakes.service';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { DEFAULT_MAIN_COLOR, DEFAULT_SECONDARY_COLOR, type SweepstakeFormValues } from './form-model';

const stripHtml = (value?: string) => value?.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const day = (iso: string) => new Date(iso).toLocaleDateString();

/** Imágenes de sorteos anteriores para que la nueva siga la misma línea. Si falla, se sigue sin ellas. */
async function referenceImages() {
  try {
    const all = await sweepstakesClient.getSweepstakes();
    return all
      .filter((s) => s.image?.includes('res.cloudinary.com'))
      .slice(0, 5)
      .map((s) => `${s.name}: ${s.image}`);
  } catch {
    return [];
  }
}

/** Las instrucciones para la IA. En inglés: es lo que mejor entiende el modelo. */
export function buildPrompt(values: SweepstakeFormValues, prizes: Prize[], references: string[]) {
  const description = values.description?.trim() || values.sweeptakeDescription?.trim();
  const prizeSummary = prizes
    .map((prize) => [prize.name, prize.description].filter(Boolean).join(': '))
    .join('; ');
  const main = values.mainColor || DEFAULT_MAIN_COLOR;
  const secondary = values.secondaryColor || DEFAULT_SECONDARY_COLOR;
  const rules = stripHtml(values.rules);

  return [
    'Create a polished promotional sweepstakes main image for MMS and web use.',
    'Use a clean retail marketing style, high contrast, premium lighting, no small unreadable text, no logos unless explicitly described.',
    'Aspect ratio close to 671x602.',
    references.length &&
      `Use these existing Cloudinary sweepstakes images as visual inspiration for composition, promotional style, and campaign energy, without copying them exactly: ${references.join(' | ')}.`,
    values.name?.trim() && `Sweepstake name: ${values.name.trim()}.`,
    description && `Description: ${description}.`,
    prizeSummary && `Prizes: ${prizeSummary}.`,
    values.startDate && `Start date: ${day(values.startDate)}.`,
    values.endDate && `End date: ${day(values.endDate)}.`,
    rules && `Rules context: ${rules}.`,
    `Use this two-color palette as the main visual identity: primary ${main}, secondary ${secondary}.`,
    `Keep the palette balanced with those colors as dominant accents: ${main}, ${secondary}.`,
  ]
    .filter(Boolean)
    .join(' ');
}

/** Pide una imagen a la IA con los datos del sorteo y la entrega como archivo. */
export function useAiImage() {
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);

  const generate = async (values: SweepstakeFormValues, prizes: Prize[]) => {
    if (!values.name?.trim() && !values.description?.trim() && !prizes.length) {
      toast.error('Primero escribe el nombre del sorteo o elige un premio.');
      return;
    }
    setBusy(true);
    const prompt = buildPrompt(values, prizes, await referenceImages());
    let received = '';
    const receive = (next?: string) => {
      if (!next) return;
      received = next;
      setUrl(next);
    };
    const fail = () => toast.error('No se pudo hacer la imagen. Inténtalo otra vez.');
    try {
      await generateImage(
        { prompt, provider: 'gemini' },
        () => undefined,
        (image) => receive(image.url),
        (meta) => {
          if (!received) receive(meta.images?.[0]?.url);
          if (!received) fail();
        },
        fail
      );
    } catch {
      fail();
    } finally {
      setBusy(false);
    }
  };

  const asFile = async () => {
    const blob = await fetchGeneratedImageBlob(url);
    return new File([blob], 'sorteo.png', { type: blob.type || 'image/png' });
  };

  return { url, busy, generate, asFile };
}
