import type { Store } from '@/services/store.service';
import type { ExtractedProduct, StepNumber } from './types';

/** El MMS muestra como mucho estos productos; el resto queda guardado en el circular. */
export const MAX_MMS_PRODUCTS = 10;

export const STEPS: ReadonlyArray<{ number: StepNumber; label: string }> = [
  { number: 1, label: 'Tienda y flyer' },
  { number: 2, label: 'Productos' },
  { number: 3, label: 'Recetas' },
  { number: 4, label: 'Prueba y envío' },
];

/** El valor es el que guarda el circular (en inglés); la etiqueta es lo que se lee. */
export const PRODUCT_CATEGORIES: ReadonlyArray<{ value: string; label: string }> = [
  { value: 'meat', label: 'Carnes' },
  { value: 'seafood', label: 'Pescados y mariscos' },
  { value: 'produce', label: 'Frutas y verduras' },
  { value: 'dairy', label: 'Lácteos' },
  { value: 'bakery', label: 'Panadería' },
  { value: 'frozen', label: 'Congelados' },
  { value: 'pantry', label: 'Despensa' },
  { value: 'beverages', label: 'Bebidas' },
  { value: 'deli', label: 'Fiambres' },
  { value: 'other', label: 'Otros' },
];

/** Cuántos productos leer del flyer. `0` = todos. */
export const EXTRACT_LIMITS: ReadonlyArray<{ value: number; label: string }> = [
  { value: 6, label: 'Los 6 principales (lo más rápido)' },
  { value: 10, label: 'Los 10 principales' },
  { value: 15, label: 'Los 15 principales' },
  { value: 20, label: 'Los 20 principales' },
  { value: 0, label: 'Todos (tarda más)' },
];

/** El producto principal va primero, y al que no trae ahorro se le pone 10%. */
export function prepareProducts<T extends { isHero?: boolean; savings?: string }>(products: T[]): T[] {
  return [...products]
    .sort((a, b) => Number(Boolean(b.isHero)) - Number(Boolean(a.isHero)))
    .map((product) => ({ ...product, savings: product.savings || '10%' }));
}

/** Vigencia como sale en el MMS, que va en inglés: "Dec 24 - Dec 30, 2026". */
export function validDatesLabel(startDate: string, endDate: string): string {
  const start = new Date(startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const end = new Date(endDate).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  return `${start} - ${end}`;
}

/** Colores y logo del MMS: sin logo de marca se usa la imagen de la tienda. */
export function previewTheme(store: Pick<Store, 'mmsTheme' | 'image'> | null) {
  if (!store) return {};
  const theme = { ...(store.mmsTheme || {}) };
  if (!theme.logoUrl && store.image && store.image !== 'no-image.jpg') theme.logoUrl = store.image;
  return theme;
}

export function blankProduct(): ExtractedProduct {
  return { name: '', price: '', unit: '', category: 'other', emoji: '', imageUrl: '', isHero: false };
}

/** Sólo un producto puede ser el principal: marcar uno desmarca a los demás. */
export function toggleHero(products: ExtractedProduct[], index: number): ExtractedProduct[] {
  return products.map((product, i) => ({
    ...product,
    isHero: i === index ? !product.isHero : false,
  }));
}

export function replaceAt<T>(items: T[], index: number, patch: Partial<T>): T[] {
  return items.map((item, i) => (i === index ? { ...item, ...patch } : item));
}
