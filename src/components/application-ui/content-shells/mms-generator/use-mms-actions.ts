'use client';

import { circularService } from '@/services/circular.service';
import { useState } from 'react';
import type { AiRecipe, ExtractedProduct, GenerationResult } from './types';

interface Options {
  circularId: string;
  storeSlug: string;
  campaignCode: string;
  /** Los productos que salen en el MMS (los primeros 10). */
  products: ExtractedProduct[];
  headline: string;
  recipes: AiRecipe[];
  onGenerated: (result: GenerationResult) => void;
}

/** Guardar los cambios en el circular y generar el MMS de todos los clientes. */
export function useMmsActions({
  circularId,
  storeSlug,
  campaignCode,
  products,
  headline,
  recipes,
  onGenerated,
}: Options) {
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  const save = async () => {
    if (!circularId) return;
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      await circularService.saveProducts(circularId, products, headline, recipes);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: any) {
      setError(err.response?.data?.error || 'No se pudieron guardar los cambios. Inténtalo de nuevo.');
    } finally {
      setSaving(false);
    }
  };

  const generate = async () => {
    if (!circularId || !storeSlug || !campaignCode) {
      setError('Escribe el código de la campaña.');
      return;
    }
    setGenerating(true);
    setError('');
    try {
      // Primero se guarda: el MMS se arma con lo que hay en el circular.
      await circularService.saveProducts(circularId, products, headline, recipes);
      const result = await circularService.generateMms(circularId, storeSlug, campaignCode);
      onGenerated({ generated: result.generated || 0, skipped: result.skipped || 0 });
    } catch (err: any) {
      setError(err.response?.data?.error || 'No se pudo generar el MMS. Inténtalo de nuevo.');
    } finally {
      setGenerating(false);
    }
  };

  return { saving, saved, generating, error, save, generate };
}
