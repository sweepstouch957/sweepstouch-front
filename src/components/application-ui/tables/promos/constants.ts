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
