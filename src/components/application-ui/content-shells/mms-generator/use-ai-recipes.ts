'use client';

import { aiComplete, generateRecipeImage } from '@/services/ai.service';
import { useState } from 'react';
import { parseRecipes } from './recipe-json';
import type { AiRecipe, ExtractedProduct } from './types';

const SYSTEM_PROMPT =
  'You are a cooking expert for a Latin grocery store. Given products, suggest exactly 3 short recipes using those products. Reply with ONLY a JSON array, no markdown, no extra text. Keep each procedure to max 3 steps of max 15 words each. Schema: [{"name":"string","tags":["Latino","Familiar","Mariscos","Saludable","Rapido","Especial"],"time":"X min","ingredients":["item (max 5)"],"procedure":["step (max 3)"]}]';

const imagePrompt = (recipe: AiRecipe) =>
  `Professional food photography of "${recipe.name}", a Latin dish made with ${recipe.ingredients.slice(0, 3).join(', ')}. Overhead shot, bright natural lighting, vibrant colors, on a wooden table with fresh ingredients around it.`;

interface Options {
  products: ExtractedProduct[];
  headline: string;
  onChange: (recipes: AiRecipe[]) => void;
  /** Se llama al final, con las fotos ya puestas, para guardarlas en el circular. */
  onGenerated: (recipes: AiRecipe[]) => Promise<void>;
}

/**
 * Pide tres recetas con los productos del flyer y después una foto para cada una.
 * Las recetas se muestran apenas llegan; las fotos se van sumando de a una.
 */
export function useAiRecipes({ products, headline, onChange, onGenerated }: Options) {
  const [generating, setGenerating] = useState(false);
  const [generatingImages, setGeneratingImages] = useState(false);
  const [imageProgress, setImageProgress] = useState(0);
  const [autoSaved, setAutoSaved] = useState(false);
  const [error, setError] = useState('');

  const addImages = async (recipes: AiRecipe[]) => {
    setGeneratingImages(true);
    setImageProgress(0);
    const withImages = [...recipes];
    for (let i = 0; i < withImages.length; i++) {
      const recipe = withImages[i];
      try {
        const image = await generateRecipeImage(imagePrompt(recipe));
        if (image?.imageUrl) {
          withImages[i] = { ...recipe, imageUrl: image.imageUrl };
          onChange([...withImages]);
        }
      } catch (err) {
        console.warn(`[recipes] image gen failed for "${recipe.name}":`, err);
      }
      setImageProgress(i + 1);
    }
    setGeneratingImages(false);
    setImageProgress(0);
    return withImages;
  };

  const generate = async () => {
    setGenerating(true);
    setError('');
    try {
      const productList = products
        .map((p) => `${p.name}${p.category ? ' (' + p.category + ')' : ''}`)
        .join(', ');
      const data = await aiComplete({
        systemPrompt: SYSTEM_PROMPT,
        messages: [
          { role: 'user', content: `Campaign: "${headline || 'Weekly Deals'}". Products: ${productList}` },
        ],
        maxTokens: 4000,
        temperature: 0.7,
      });
      const raw: string = data?.content || '';
      const parsed = parseRecipes(raw);
      if (!parsed) {
        console.error('[recipes] could not parse response:', raw.slice(0, 300));
        setError('No se pudieron leer las recetas. Inténtalo de nuevo.');
        return;
      }

      onChange(parsed);
      setGenerating(false);

      const withImages = await addImages(parsed);
      try {
        await onGenerated(withImages);
        setAutoSaved(true);
        setTimeout(() => setAutoSaved(false), 4000);
      } catch {
        // Si no se pudo guardar, las recetas siguen en pantalla y se guardan con «Guardar cambios».
      }
    } catch (err: any) {
      console.error('[recipes] generation failed:', err);
      setError(err?.response?.data?.error || 'No se pudieron crear las recetas. Inténtalo de nuevo.');
    } finally {
      setGenerating(false);
    }
  };

  return { generating, generatingImages, imageProgress, autoSaved, error, generate };
}
