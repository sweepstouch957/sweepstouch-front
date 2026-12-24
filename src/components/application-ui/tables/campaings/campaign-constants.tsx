/** Etiquetas, colores y formatos del listado de campañas: un solo lugar para tarjeta, tabla y filtros. */
import type { Campaing, CampaingStatus } from '@/models/campaing';
import { Chip } from '@mui/material';
import type { Theme } from '@mui/material/styles';
import { es } from 'date-fns/locale';
import { formatInTimeZone } from 'date-fns-tz';

type ChipColor = 'warning' | 'success' | 'info' | 'primary' | 'error' | 'default';

export const STATUS_CONFIG: Record<string, { label: string; color: ChipColor }> = {
  scheduled: { label: 'Programada', color: 'warning' },
  completed: { label: 'Completada', color: 'success' },
  draft: { label: 'Borrador', color: 'info' },
  active: { label: 'Activa', color: 'primary' },
  progress: { label: 'En curso', color: 'primary' },
  cancelled: { label: 'Cancelada', color: 'error' },
};

/** Estados que ofrece el filtro, en el orden del selector. */
export const STATUS_FILTER_OPTIONS = ['active', 'completed', 'draft', 'scheduled', 'cancelled'];

export const PLATFORM_OPTIONS = [
  { value: 'bandwidth', label: 'Bandwidth' },
  { value: 'infobip', label: 'Infobip' },
  { value: 'twilio', label: 'Twilio' },
];

export const platformColors = (theme: Theme): Record<string, string> => ({
  bandwidth: theme.palette.info.main,
  infobip: theme.palette.primary.main,
  twilio: theme.palette.error.main,
});

export function CampaignStatusChip({ status }: { status: CampaingStatus }) {
  const cfg = STATUS_CONFIG[status] ?? { label: String(status), color: 'default' as const };
  return (
    <Chip
      size="small"
      variant="outlined"
      label={cfg.label}
      color={cfg.color}
    />
  );
}

/** % entregado sobre la audiencia. */
export const deliveryPctOf = (campaign: Pick<Campaing, 'sent' | 'audience'>) => {
  const audience = campaign?.audience ?? 0;
  return audience > 0 ? Math.round(((campaign?.sent ?? 0) / audience) * 100) : 0;
};

export const getRateColor = (theme: Theme, rate: number) =>
  rate >= 90
    ? theme.palette.success.main
    : rate >= 75
      ? theme.palette.warning.main
      : theme.palette.error.main;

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
 * "Sale" en el panel de una tienda: día en español ("Jue 24 dic") y hora ("10:00 am"), los dos
 * en hora de Nueva York. El año sólo aparece si no es el año en curso.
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

/** Estado en palabras del diseño del panel de tienda y el tono de su píldora. */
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
