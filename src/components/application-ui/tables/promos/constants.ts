import type { PromoCategory, PromoType } from '@/services/promo.service';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

/** Dónde se muestra el anuncio. La etiqueta es una clave de traducción. */
export const PROMO_TYPES: { value: PromoType; label: string }[] = [
  { value: 'tablet', label: 'Tablet' },
  { value: 'app', label: 'App' },
  { value: 'kiosk', label: 'Kiosk' },
];

export const promoTypeLabel = (type?: string) =>
  PROMO_TYPES.find((t) => t.value === type)?.label ?? type ?? '';

/** Clave de traducción de la categoría. */
export const CATEGORY_KEY: Record<PromoCategory, string> = {
  generic: 'Generic',
  custom: 'Custom',
};

export const formatPromoDate = (value: string, pattern = 'dd MMM yyyy') =>
  format(new Date(value), pattern, { locale: es });

/** Dónde se muestra, con las palabras del panel de tienda. */
export const PLACE_LABEL: Record<string, string> = {
  tablet: 'Tablet',
  kiosk: 'Kiosko',
  app: 'App',
};

export const placeLabel = (type?: string) => PLACE_LABEL[type ?? ''] ?? type ?? '';

/**
 * Vigencia en una frase: "Del 17 al 23 de diciembre". Repite el mes sólo si
 * cambia, y pone el año sólo cuando no es el de hoy.
 */
export function promoDateRange(start: string, end: string, today = new Date()): string {
  const from = new Date(start);
  const to = new Date(end);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) return '';

  const sameYear = from.getFullYear() === to.getFullYear();
  const sameMonth = sameYear && from.getMonth() === to.getMonth();
  const year = (d: Date) => (d.getFullYear() === today.getFullYear() ? '' : ` de ${d.getFullYear()}`);
  const long = (d: Date) => `${format(d, "d 'de' MMMM", { locale: es })}${year(d)}`;

  const fromText = sameMonth ? format(from, 'd') : sameYear ? format(from, "d 'de' MMMM", { locale: es }) : long(from);
  return `Del ${fromText} al ${long(to)}`;
}
