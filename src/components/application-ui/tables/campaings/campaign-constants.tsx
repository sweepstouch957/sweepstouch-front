/** Etiquetas, opciones de filtro y formatos del listado de campañas: un solo lugar para tabla, tarjetas y filtros. */
import type { Campaing } from '@/models/campaing';
import { es } from 'date-fns/locale';
import { formatInTimeZone } from 'date-fns-tz';

/** Valor de "sin filtrar" en las pestañas y los selectores (al servidor viaja vacío). */
export const ANY = 'all';

/** Pestañas por estado del listado general, en el orden en que se leen. */
export const STATUS_TABS = [
  { value: ANY, label: 'Todas' },
  { value: 'scheduled', label: 'Programadas' },
  { value: 'completed', label: 'Enviadas' },
  { value: 'draft', label: 'Borradores' },
  { value: 'active', label: 'En curso' },
  { value: 'cancelled', label: 'Canceladas' },
];

export const TYPE_OPTIONS = [
  { value: ANY, label: 'Todos' },
  { value: 'SMS', label: 'Sólo texto (SMS)' },
  { value: 'MMS', label: 'Con imagen (MMS)' },
  { value: 'MIXED', label: 'Con tarjetas RCS' },
];

export const PLATFORM_OPTIONS = [
  { value: 'bandwidth', label: 'Bandwidth' },
  { value: 'infobip', label: 'Infobip' },
  { value: 'twilio', label: 'Twilio' },
];

/** Tramos de entrega que entiende el servidor (`deliveryRate`). */
export const DELIVERY_OPTIONS = [
  { value: ANY, label: 'Cualquiera' },
  { value: '0', label: 'No llegó ninguno (0%)' },
  { value: 'lt_20', label: 'Menos de 20%' },
  { value: 'lt_50', label: 'Menos de 50%' },
  { value: 'gt_50', label: 'Más de 50%' },
  { value: 'gt_80', label: 'Más de 80%' },
  { value: '100', label: 'Llegaron todos (100%)' },
];

/** Nombre del proveedor que envió la campaña, tal como se escribe. */
export const platformLabel = (platform?: string) =>
  PLATFORM_OPTIONS.find((o) => o.value === platform)?.label ?? platform ?? '';

/** % entregado sobre la audiencia. */
export const deliveryPctOf = (campaign: Pick<Campaing, 'sent' | 'audience'>) => {
  const audience = campaign?.audience ?? 0;
  return audience > 0 ? Math.round(((campaign?.sent ?? 0) / audience) * 100) : 0;
};

const NY = 'America/New_York';

/**
 * Día y hora de envío, LOS DOS en hora de Nueva York (la del scheduler). Antes el día salía
 * en la hora del navegador y la hora en la de NY: cerca de medianoche el día quedaba corrido.
 */
export const nyStart = (startDate?: Date | string | null, dayFormat = 'dd/MM/yy') =>
  startDate
    ? {
        day: formatInTimeZone(new Date(startDate), NY, dayFormat),
        time: formatInTimeZone(new Date(startDate), NY, 'hh:mm a'),
      }
    : null;

/**
 * "Sale" en palabras: día en español ("Jue 24 dic") y hora ("10:00 am"), los dos en hora de
 * Nueva York. El año sólo aparece si no es el año en curso.
 */
export const nySale = (startDate?: Date | string | null, now: Date = new Date()) => {
  if (!startDate) return null;
  const date = new Date(startDate);
  if (Number.isNaN(date.getTime())) return null;
  const sameYear = formatInTimeZone(date, NY, 'yyyy') === formatInTimeZone(now, NY, 'yyyy');
  const day = formatInTimeZone(date, NY, sameYear ? 'EEE d MMM' : 'EEE d MMM yyyy', { locale: es });
  return {
    day: day.charAt(0).toUpperCase() + day.slice(1),
    time: formatInTimeZone(date, NY, 'h:mm a').toLowerCase(),
  };
};

/** Estado en palabras simples y el tono de su píldora (kit `StatusPill`). */
export const STORE_STATUS: Record<
  string,
  { label: string; tone: 'neutral' | 'success' | 'warning' | 'error' | 'info' }
> = {
  scheduled: { label: 'Programada', tone: 'info' },
  completed: { label: 'Enviada', tone: 'success' },
  draft: { label: 'Borrador', tone: 'neutral' },
  active: { label: 'En curso', tone: 'warning' },
  progress: { label: 'En curso', tone: 'warning' },
  cancelled: { label: 'Cancelada', tone: 'error' },
};

export const storeHref = (storeId: string) => `/admin/management/stores/edit/${storeId}`;
export const statsHref = (campaignId: string) => `/admin/management/campaings/stats/${campaignId}`;
export const editHref = (campaignId: string) => `/admin/management/campaings/edit/${campaignId}`;

/** Abre la tienda de la campaña en otra pestaña. */
export const openStore = (campaign: Campaing) => {
  if (campaign.store?._id) window.open(storeHref(campaign.store._id), '_blank');
};
