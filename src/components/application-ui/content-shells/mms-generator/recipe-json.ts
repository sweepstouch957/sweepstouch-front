import type { AiRecipe } from './types';

/** El primer arreglo JSON bien formado del texto; ignora cercas de código y prosa al final. */
function extractFirstJsonArray(text: string): string | null {
  const start = text.indexOf('[');
  if (start === -1) return null;
  let depth = 0;
  let inString = false;
  let escape = false;
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (escape) {
      escape = false;
      continue;
    }
    if (c === '\\' && inString) {
      escape = true;
      continue;
    }
    if (c === '"') {
      inString = !inString;
      continue;
    }
    if (inString) continue;
    if (c === '[') depth++;
    if (c === ']') {
      depth--;
      if (depth === 0) return text.slice(start, i + 1);
    }
  }
  return null;
}

/**
 * Las recetas COMPLETAS de un arreglo cortado a la mitad: el modelo a veces deja la
 * respuesta sin terminar y se aprovecha lo que sí llegó entero.
 */
function extractCompleteRecipes(text: string): AiRecipe[] {
  const recipes: AiRecipe[] = [];
  let i = text.indexOf('{');
  while (i !== -1) {
    let depth = 0;
    let inString = false;
    let escape = false;
    let j = i;
    for (; j < text.length; j++) {
      const c = text[j];
      if (escape) {
        escape = false;
        continue;
      }
      if (c === '\\' && inString) {
        escape = true;
        continue;
      }
      if (c === '"') {
        inString = !inString;
        continue;
      }
      if (inString) continue;
      if (c === '{') depth++;
      if (c === '}') {
        depth--;
        if (depth === 0) break;
      }
    }
    if (depth === 0 && j < text.length) {
      try {
        const recipe = JSON.parse(text.slice(i, j + 1)) as AiRecipe;
        if (recipe.name && Array.isArray(recipe.ingredients)) recipes.push(recipe);
      } catch {
        // Un objeto roto no impide aprovechar los demás.
      }
    }
    i = text.indexOf('{', j + 1);
  }
  return recipes;
}

/** Las recetas de la respuesta del modelo, o `null` si no se pudo leer ninguna. */
export function parseRecipes(raw: string): AiRecipe[] | null {
  let parsed: AiRecipe[] | null = null;
  const json = extractFirstJsonArray(raw);
  if (json) {
    try {
      parsed = JSON.parse(json);
    } catch {
      // Arreglo cortado: se intenta receta por receta.
    }
  }
  if (!parsed || parsed.length === 0) {
    const recovered = extractCompleteRecipes(raw);
    if (recovered.length > 0) parsed = recovered;
  }
  return parsed && parsed.length > 0 ? parsed : null;
}
