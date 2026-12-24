/** Etiquetas, colores y formatos del listado de campañas: un solo lugar para tarjeta, tabla y filtros. */
import type { Campaing, CampaingStatus } from '@/models/campaing';
import { Chip } from '@mui/material';
import type { Theme } from '@mui/material/styles';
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

export const storeHref = (storeId: string) => `/admin/management/stores/edit/${storeId}`;
export const statsHref = (campaignId: string) => `/admin/management/campaings/stats/${campaignId}`;
export const editHref = (campaignId: string) => `/admin/management/campaings/edit/${campaignId}`;

/** Abre la tienda de la campaña en otra pestaña. */
export const openStore = (campaign: Campaing) => {
  if (campaign.store?._id) window.open(storeHref(campaign.store._id), '_blank');
};
