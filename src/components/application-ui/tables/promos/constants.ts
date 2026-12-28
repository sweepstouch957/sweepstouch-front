import type { Promo, PromoType } from '@/services/promo.service';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

/** Dónde se muestra el anuncio. La etiqueta es una clave de traducción. */
export const PROMO_TYPES: { value: PromoType; label: string }[] = [
  { value: 'tablet', label: 'Tablet' },
  { value: 'app', label: 'App' },
  { value: 'kiosk', label: 'Kiosk' },
];

/** Dónde se muestra, con las palabras del panel de tienda. */
export const PLACE_LABEL: Record<string, string> = {
  tablet: 'Tablet',
  kiosk: 'Kiosko',
  app: 'App',
};

export const placeLabel = (type?: string) => PLACE_LABEL[type ?? ''] ?? type ?? '';

type AdStatusTone = 'success' | 'info' | 'neutral';

/** El estado del anuncio con las palabras del panel y el tono de su píldora. */
const AD_STATUS: Record<string, { label: string; tone: AdStatusTone }> = {
  in_progress: { label: 'Activo', tone: 'success' },
  // Registros viejos guardaron 'active' para lo mismo.
  active: { label: 'Activo', tone: 'success' },
  pending: { label: 'Programado', tone: 'info' },
  completed: { label: 'Terminado', tone: 'neutral' },
};

export const adStatus = (status: string): { label: string; tone: AdStatusTone } =>
  AD_STATUS[status] ?? { label: status, tone: 'neutral' };

/**
 * A qué tienda pertenece el anuncio en el listado general. El anuncio «raíz» de un
 * sorteo no es de ninguna: es el molde que se copia a todas las tiendas del sorteo.
 */
export function adStoreLabel(promo: Pick<Promo, 'genericType' | 'storeId'>): string {
  if (promo.genericType === 'root') return 'Todas las tiendas del sorteo';
  return promo.storeId?.name || 'Sin tienda';
}

/** "1 anuncio", "12 anuncios". */
export const adCountLabel = (count: number) =>
  `${count.toLocaleString('es-US')} ${count === 1 ? 'anuncio' : 'anuncios'}`;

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
