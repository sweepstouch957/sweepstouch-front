import { generateImage } from '@/services/ai.service';
import { useState } from 'react';
import toast from 'react-hot-toast';
import type { PrizeFormValues } from './prize-form';
import { prizeImagePrompt, prizeImageReferences, type PrizeColors } from './prize-image-prompt';

/** Pide una foto del premio al generador. La imagen no se guarda sola en el premio. */
export function usePrizeImage() {
  const [imageUrl, setImageUrl] = useState('');
  const [generating, setGenerating] = useState(false);

  const generate = async (values: PrizeFormValues, colors: PrizeColors) => {
    if (![values.name, values.description, values.details].some((text) => text.trim())) {
      toast.error('Escribe primero el nombre o la descripción del premio.');
      return;
    }

    setGenerating(true);
    const prompt = prizeImagePrompt(values, colors, await prizeImageReferences());
    let url = '';
    const show = (next: string) => {
      url = next;
      setImageUrl(next);
    };

    await generateImage(
      { prompt, provider: 'gemini' },
      () => undefined,
      (image) => show(image.url),
      (meta) => {
        const fallback = meta.images?.[0]?.url;
        if (!url && fallback) show(fallback);
        setGenerating(false);
        if (url) toast.success('La imagen está lista. Descárgala para usarla.');
      },
      () => {
        setGenerating(false);
        toast.error('No se pudo crear la imagen. Inténtalo de nuevo.');
      }
    );
  };

  return { imageUrl, generating, generate };
}
