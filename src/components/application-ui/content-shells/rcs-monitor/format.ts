/** Números, dinero y fechas de la pantalla, siempre en el mismo formato. */

export const formatNumber = (value?: number) => (value ?? 0).toLocaleString('es-US');

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
export const centsToUsd = (cents?: number) => usd.format((cents || 0) / 100);

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const MONTH = /^\d{4}-\d{2}$/;
const WEEK = /^(\d{4})-W(\d{2})$/;

/**
 * Punto del eje de tiempo tal como lo agrupa el servidor:
 * "2026-03-12" → "12 mar", "2026-03" → "mar 2026", "2026-W12" → "Semana 12".
 */
export function formatPeriodLabel(date: string) {
  // Al mediodía para que la zona horaria no corra la fecha un día atrás.
  if (DAY.test(date)) return shortDay(`${date}T12:00:00`);
  if (MONTH.test(date)) {
    return new Date(`${date}-01T12:00:00`).toLocaleDateString('es-US', {
      month: 'short',
      year: 'numeric',
    });
  }
  const week = WEEK.exec(date);
  return week ? `Semana ${Number(week[2])}` : date;
}

/** "12 mar": fecha corta para rangos y listas. */
export function shortDay(date: string | number | Date) {
  return new Date(date).toLocaleDateString('es-US', { day: 'numeric', month: 'short' });
}

/** Las tiendas llegan sólo con su identificador ("super-fresh-nj"): se muestra legible. */
export function storeNameFromSlug(slug?: string) {
  if (!slug) return 'Tienda sin nombre';
  return slug
    .split('-')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

const CATEGORY_LABELS: Record<string, string> = {
  meat: 'Carnes',
  produce: 'Frutas y verduras',
  beverages: 'Bebidas',
  dairy: 'Lácteos',
  pantry: 'Despensa',
  frozen: 'Congelados',
  bakery: 'Panadería',
  deli: 'Fiambres',
  snacks: 'Botanas',
  grocery: 'Abarrotes',
  household: 'Hogar',
  other: 'Otros',
};

/** Clave estable de categoría: el servidor las manda en inglés y sin uniformar. */
export const categoryKey = (category?: string) => category?.trim().toLowerCase() || 'other';

export function categoryLabel(category?: string) {
  const key = categoryKey(category);
  return CATEGORY_LABELS[key] ?? key.charAt(0).toUpperCase() + key.slice(1);
}
