import { formatDate } from '@/components/application-ui/content-shells/store-managment/panel/billing/utils/billingFormatters';
import type { EventStoreRow } from '@/services/sweepstakes.service';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { kioskUrl, sweepstakeLandingUrl } from 'src/utils/sweepstouch-urls';

export type Period = '7' | '30' | '90';

/** Días que cubre la gráfica. Los totales y la lista son siempre desde el principio. */
export const PERIODS: { value: Period; label: string }[] = [
  { value: '7', label: '7 días' },
  { value: '30', label: '30 días' },
  { value: '90', label: '90 días' },
];

type StatusMeta = { label: string; tone: 'success' | 'neutral' | 'error' };

const EVENT_STATUS: Record<string, StatusMeta> = {
  'in progress': { label: 'En curso', tone: 'success' },
  active: { label: 'En curso', tone: 'success' },
  completed: { label: 'Terminado', tone: 'neutral' },
  cancelled: { label: 'Cancelado', tone: 'error' },
  draft: { label: 'Borrador', tone: 'neutral' },
};

export const eventStatus = (status: string): StatusMeta =>
  EVENT_STATUS[status] ?? { label: status, tone: 'neutral' };

/** Qué se le pregunta a la persona al registrarse. */
const REGISTRATION_KIND: Record<string, string> = {
  event: 'Pregunta si es dueño o empleado',
  nsa: 'Pregunta si es dueño o vendedor',
  generic: 'Registro normal',
};

export const registrationKind = (type?: string) =>
  type ? (REGISTRATION_KIND[type] ?? type) : '';

export const count = (n: number) => n.toLocaleString('es-US');

/** El enlace público para registrarse: el que va en el QR impreso. */
export function registrationLink(row: EventStoreRow): string {
  const base = row.sweepstake?.confirmationLink?.replace(/\/+$/, '');
  if (base) return `${base}/${row.store.slug}`;
  return row.store.genericOptinLink || '';
}

/** El enlace que soporte técnico carga en las tablets del evento. */
export const tabletLink = (row: EventStoreRow) => kioskUrl(row.store.slug);

/** La página donde la gente se anota sola: es el que se comparte en redes. */
export const sweepstakePageLink = (row: EventStoreRow) => sweepstakeLandingUrl(row.sweepstake?._id);

/** "Del 3 mar 2026 al 5 mar 2026", o vacío si el sorteo no tiene fechas. */
export function eventDates(row: EventStoreRow): string {
  const { startDate, endDate } = row.sweepstake ?? {};
  if (!startDate && !endDate) return 'Sin fechas';
  return `Del ${formatDate(startDate)} al ${formatDate(endDate)}`;
}

/** "5 mar 2026, 4:20 p. m.", o la frase para quien todavía no tiene registros. */
export function lastRegistration(iso: string | null): string {
  const date = iso ? new Date(iso) : null;
  if (!date || Number.isNaN(date.getTime())) return 'Todavía nadie';
  return format(date, 'd MMM yyyy, h:mm aaaa', { locale: es });
}

/** Quiénes son los registrados. Sólo las ferias NSA lo preguntan de esta forma. */
export function rolesSummary(row: EventStoreRow): string {
  if (row.sweepstake?.optinType !== 'nsa') return '';
  const parts = [
    `${count(row.ownerManager)} dueños o gerentes`,
    `${count(row.sellerBrand)} vendedores o marcas`,
  ];
  if (row.noRole > 0) parts.push(`${count(row.noRole)} sin responder`);
  return parts.join(' · ');
}
