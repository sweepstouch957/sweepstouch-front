import type { Circular } from '@/services/circular.service';

/** Un producto del flyer, tal como lo guarda el circular. */
export interface ExtractedProduct {
  _id?: string;
  name: string;
  price: string;
  unit?: string;
  originalPrice?: string;
  savings?: string;
  category?: string;
  emoji?: string;
  imageUrl?: string;
  isHero?: boolean;
}

export interface AiRecipe {
  name: string;
  tags: string[];
  time: string;
  ingredients: string[];
  procedure: string[];
  savings?: string;
  imageUrl?: string;
}

export type StepNumber = 1 | 2 | 3 | 4;

/** Lo que devuelve el servidor al terminar de generar los MMS. */
export interface GenerationResult {
  generated: number;
  skipped: number;
}

/** El circular que la tienda ya tenía; el detalle trae además sus recetas. */
export type ExistingCircular = Circular & { recipes?: AiRecipe[] };

/** Lo que avisa el paso del flyer cuando termina de leer los productos. */
export interface ExtractedFlyer {
  products: ExtractedProduct[];
  headline: string;
  validDates?: string;
  /** Se pidió un tope y el flyer lo llenó: probablemente quedan productos sin leer. */
  hasMore?: boolean;
}
