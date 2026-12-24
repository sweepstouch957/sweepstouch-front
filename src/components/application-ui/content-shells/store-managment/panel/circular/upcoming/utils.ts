/** Tipos, constantes y formateadores puros de la pestaña Próximos. */
import type { StoreBanner, StoreProduct, UpcomingGroup } from '@/services/circular';

const TZ = 'America/New_York';
const DAY = 24 * 60 * 60 * 1000;

// Cards que se pintan por grupo antes de "Ver los restantes".
export const GROUP_PREVIEW = 24;

/** Banner programado tal como lo devuelve getUpcoming (con su día de salida). */
export type UpcomingBanner = StoreBanner & { day: string };

export type Confirm =
  | { kind: 'group'; group: UpcomingGroup }
  | { kind: 'publish'; product: StoreProduct }
  | { kind: 'cancel'; product: StoreProduct };

/** Producto a editar + imagen de SU origen. `fromCampaign` decide qué botón del editor la usa:
 *  arte de campaña → "Recortar flyer"; circular semanal → "Recortar circular". */
export type EditorTarget = { product: StoreProduct; flyerUrl: string; fromCampaign: boolean };

/** Corrección hecha en la card: nombre, marca y tamaño van a la ficha; precio y regular, a
 *  lo que VA a salir. `revert` devuelve el campo a lo guardado si el servidor la rechaza. */
export type UpcomingPatch = {
  name?: string;
  brand?: string;
  size?: string;
  price?: string;
  originalPrice?: string;
};
export type UpcomingPatchFn = (id: string, body: UpcomingPatch, revert?: () => void) => void;

/** Lo que se escribe al agregar un producto a mano a un grupo. */
export type NewUpcomingProduct = {
  name: string;
  brand: string;
  size: string;
  price: string;
  originalPrice: string;
};

export type AgentsOptions = {
  /** Yuno: segunda pasada por secciones. */
  missing: boolean;
  /** Gauche: rehacer todas las fotos del flyer. */
  photos: boolean;
};

// Un formateador por formato (crear uno por llamada en listas largas se nota).
// `day` es YYYY-MM-DD de la tienda: se fija al mediodía UTC para que no cambie de día.
const longDayFmt = new Intl.DateTimeFormat('es-ES', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});
const monthFmt = new Intl.DateTimeFormat('es-ES', { month: 'short', timeZone: 'UTC' });
const shortFmt = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', timeZone: TZ });
const todayFmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ });

const dayDate = (day: string) => new Date(`${day}T12:00:00Z`);

/** "jueves, 23 de octubre". */
export const fmtDay = (day: string) => longDayFmt.format(dayDate(day));

/** "oct" (para la ficha de fecha del grupo). */
export const fmtMonth = (day: string) => monthFmt.format(dayDate(day));

/** "23 oct" en hora de la tienda. */
export const fmtShort = (iso: string) => shortFmt.format(new Date(iso));

/** "hoy", "mañana", "en 3 días" — contado en días calendario de la tienda. */
export function relDay(day: string) {
  const today = todayFmt.format(new Date());
  const diff = Math.round(
    (Date.parse(`${day}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / DAY
  );
  if (diff <= 0) return 'hoy';
  if (diff === 1) return 'mañana';
  return `en ${diff} días`;
}

/** "23 oct → 29 oct": el fin del banner es exclusivo, se muestra el último día que corre. */
export const bannerRange = (b: UpcomingBanner) =>
  `${fmtShort(b.startDate)} → ${fmtShort(new Date(+new Date(b.endDate) - 1).toISOString())}`;

/** Título legible del origen del grupo (campaña o circular). */
export const originLabel = (c: NonNullable<UpcomingGroup['circular']>) =>
  c.fromCampaign ? `Campaña · ${c.title.replace(/^Campaña:\s*/, '')}` : c.title || 'Circular';

/** "Sale mañana · jueves 24 de diciembre". */
export const saleTitle = (day: string) => `Sale ${relDay(day)} · ${fmtDay(day).replace(',', '')}`;

/** De dónde vienen los productos del grupo, en una frase: "del flyer de la campaña «Ofertas»". */
export function originPhrase(c: UpcomingGroup['circular']) {
  if (!c) return '';
  if (!c.fromCampaign) return 'del circular';
  const title = c.title.replace(/^Campaña:\s*/, '').trim();
  return title ? `del flyer de la campaña «${title}»` : 'del flyer de la campaña';
}

/** Qué le pasa al producto ese día: entra nuevo, cambia de precio o sigue como está. */
export type UpcomingKind = 'new' | 'price' | 'same';
export function upcomingKind(p: StoreProduct): UpcomingKind {
  if (p.pending?.isNew) return 'new';
  return p.price && p.price !== p.pending?.price ? 'price' : 'same';
}

export const KIND_LABEL: Record<UpcomingKind, string> = {
  new: 'Nuevo',
  price: 'Cambia de precio',
  same: 'Ya está en la lista',
};

/** "LB · $1.29 · regular $1.99" / "20 LB · $9.99, antes $10.99": lo que va a ver el cliente. */
export function upcomingLine(p: StoreProduct) {
  const pend = p.pending;
  const price = pend?.price?.trim() || p.price?.trim() || '';
  const kind = upcomingKind(p);
  const priced =
    kind === 'price' && price
      ? `${price}, antes ${p.price}`
      : [price, pend?.originalPrice?.trim() ? `regular ${pend.originalPrice.trim()}` : '']
          .filter(Boolean)
          .join(' · ');
  return [p.size?.trim() || p.unit?.trim() || '', priced].filter(Boolean).join(' · ') || 'Sin precio';
}
