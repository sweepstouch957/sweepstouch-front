import {
  formatDate,
  formatMoney,
} from '@/components/application-ui/content-shells/store-managment/panel/billing/utils/billingFormatters';
import type {
  CampaignProduct,
  CampaignProposal,
  CampaignRequest,
  CampaignRequestStats,
  CampaignRequestStatus,
  ListRequestsParams,
  RepositoryProduct,
} from '@/services/campaign-request.service';

/** Solicitudes que se piden al servidor por página. */
export const PAGE_SIZE = 25;

export type Tone = 'neutral' | 'success' | 'warning' | 'error' | 'info';

/** Lo que se ve en la lista: todas o las de un solo estado. */
export type StatusFilter = 'all' | CampaignRequestStatus;

/** Los cuatro pasos por los que pasa una solicitud, en orden. */
export const REQUEST_STEPS = [
  { label: 'Pedido', hint: 'La tienda pide por WhatsApp' },
  { label: 'Diseño', hint: 'Le enviamos el diseño' },
  { label: 'Aprobación', hint: 'La tienda contesta' },
  { label: 'Campaña', hint: 'Se programa y se envía' },
] as const;

type StatusMeta = {
  /** Una solicitud: "Aprobada". */
  label: string;
  /** El grupo, para el filtro: "Aprobadas". */
  plural: string;
  tone: Tone;
  /** Paso en curso (índice de REQUEST_STEPS). 4 = todo hecho, -1 = fuera del camino. */
  step: number;
  /** Qué falta, en una frase. */
  nextStep: string;
};

const STATUS: Record<CampaignRequestStatus, StatusMeta> = {
  collecting: {
    label: 'Tomando datos',
    plural: 'Tomando datos',
    tone: 'neutral',
    step: 0,
    nextStep: 'El asistente de WhatsApp todavía le está pidiendo los datos a la tienda.',
  },
  pending_design: {
    label: 'Por diseñar',
    plural: 'Por diseñar',
    tone: 'warning',
    step: 1,
    nextStep: 'Falta preparar el diseño y enviárselo a la tienda.',
  },
  in_review: {
    label: 'Por aprobar',
    plural: 'Por aprobar',
    tone: 'info',
    step: 2,
    nextStep: 'La tienda ya recibió el diseño por WhatsApp. Falta que conteste si lo aprueba.',
  },
  change_requested: {
    label: 'Con cambios',
    plural: 'Con cambios',
    tone: 'error',
    step: 1,
    nextStep: 'La tienda pidió cambios. Hay que corregir el diseño y volver a enviarlo.',
  },
  approved: {
    label: 'Aprobada',
    plural: 'Aprobadas',
    tone: 'success',
    step: 3,
    nextStep: 'La tienda aprobó el diseño. Falta programar la campaña.',
  },
  scheduled: {
    label: 'Programada',
    plural: 'Programadas',
    tone: 'success',
    step: 3,
    nextStep: 'La campaña ya está programada. Sale en la fecha de inicio.',
  },
  active: {
    label: 'En curso',
    plural: 'En curso',
    tone: 'success',
    step: 3,
    nextStep: 'La campaña ya salió a los clientes de la tienda.',
  },
  completed: {
    label: 'Terminada',
    plural: 'Terminadas',
    tone: 'neutral',
    step: 4,
    nextStep: 'La campaña terminó. No queda nada por hacer.',
  },
  cancelled: {
    label: 'Cancelada',
    plural: 'Canceladas',
    tone: 'neutral',
    step: -1,
    nextStep: 'Esta solicitud se canceló. No queda nada por hacer.',
  },
};

/** Nombre, color y paso de un estado. Uno que el panel no conoce se muestra tal cual llega. */
export function statusMeta(status: CampaignRequestStatus): StatusMeta {
  return STATUS[status] ?? { label: status, plural: status, tone: 'neutral', step: -1, nextStep: '' };
}

/** Estados por los que se puede filtrar, en el orden en que avanza una solicitud. */
const FILTERABLE: CampaignRequestStatus[] = [
  'pending_design',
  'in_review',
  'change_requested',
  'approved',
  'scheduled',
  'active',
  'completed',
  'cancelled',
];

export const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'Todas' },
  ...FILTERABLE.map((value) => ({ value, label: STATUS[value].plural })),
];

/** Los números del resumen: cada uno suma uno o varios estados. */
export const PIPELINE: { label: string; statuses: CampaignRequestStatus[] }[] = [
  { label: 'Por diseñar', statuses: ['pending_design'] },
  { label: 'Por aprobar', statuses: ['in_review'] },
  { label: 'Con cambios', statuses: ['change_requested'] },
  { label: 'Aprobadas', statuses: ['approved', 'scheduled', 'active'] },
  { label: 'Terminadas', statuses: ['completed'] },
];

export const pipelineCount = (stats: CampaignRequestStats, statuses: CampaignRequestStatus[]) =>
  statuses.reduce((sum, status) => sum + (stats[status] ?? 0), 0);

/** Lo que se le pide al servidor. `page` empieza en 0: así cuenta el servidor. */
export function listParams({
  page,
  status,
  storeId,
}: {
  page: number;
  status: StatusFilter;
  storeId?: string;
}): ListRequestsParams {
  return {
    page,
    limit: PAGE_SIZE,
    ...(status !== 'all' && { status }),
    ...(storeId && { store: storeId }),
  };
}

/** Qué decir cuando la lista queda vacía: no es lo mismo no encontrar que no tener. */
export function emptyMessage(filtered: boolean): { title: string; hint: string } {
  return filtered
    ? {
        title: 'No hay solicitudes con ese filtro',
        hint: 'Toca «Quitar filtros» para ver la lista completa.',
      }
    : {
        title: 'Todavía no hay solicitudes',
        hint: 'Aparecen solas cuando una tienda pide una campaña por WhatsApp.',
      };
}

/**
 * Día de inicio o fin de la campaña. Se guarda como medianoche UTC, así que se lee
 * sólo la parte de la fecha: con la hora, en América saldría el día anterior.
 */
export const campaignDay = (iso?: string) => (iso ? formatDate(iso.slice(0, 10)) : '');

/** "3 dic 2026 al 10 dic 2026", o lo que haya. */
export function campaignDates(request: Pick<CampaignRequest, 'startDate' | 'endDate'>): string {
  const start = campaignDay(request.startDate);
  const end = campaignDay(request.endDate);
  if (start && end) return `${start} al ${end}`;
  if (start) return `Desde el ${start}`;
  if (end) return `Hasta el ${end}`;
  return '';
}

export const daysLabel = (days?: number) => (days ? `${days} ${days === 1 ? 'día' : 'días'}` : '');

/** "$2.49/lb". Vacío cuando el producto no trae precio. */
export const productPrice = (product: CampaignProduct) =>
  product.price == null ? '' : `${formatMoney(product.price)}${product.unit ? `/${product.unit}` : ''}`;

export const storeLabel = (request: CampaignRequest) =>
  request.storeName ?? request.storeSlug ?? 'Tienda sin nombre';

export const requestTitle = (request: CampaignRequest) => request.title ?? 'Solicitud sin nombre';

/** Cómo va un diseño enviado. "rejected" sólo pasa cuando la tienda pide cambios. */
const PROPOSAL_STATUS: Record<CampaignProposal['status'], { label: string; tone: Tone }> = {
  pending: { label: 'Esperando respuesta', tone: 'info' },
  approved: { label: 'Aprobado', tone: 'success' },
  rejected: { label: 'Pidió cambios', tone: 'error' },
};

export const proposalMeta = (status: CampaignProposal['status']) =>
  PROPOSAL_STATUS[status] ?? { label: status, tone: 'neutral' as Tone };

/** Recordatorios que el asistente le manda a la tienda antes de que salga la campaña. */
export const previewLabel = (type: string) => {
  if (type === '6h') return 'Recordatorio 6 horas antes';
  if (type === '1h') return 'Recordatorio 1 hora antes';
  return 'Aviso de que la campaña empezó';
};

/** Estados en los que ya no se manda otro diseño. */
const DESIGN_CLOSED: CampaignRequestStatus[] = ['approved', 'active', 'completed', 'cancelled'];

/**
 * Si se puede enviar un diseño. Es la suma de los dos botones que había: el de la
 * cabecera se apagaba en los estados cerrados y el de «primer diseño» (visible sólo
 * sin diseños enviados) no se apagaba nunca.
 */
export const canSendDesign = (request: Pick<CampaignRequest, 'status' | 'proposals'>) =>
  !DESIGN_CLOSED.includes(request.status) || !request.proposals?.length;

/** Lo que se puede corregir del pedido. Es también lo que se manda al guardar. */
export type RequestEdit = Pick<
  CampaignRequest,
  'title' | 'startDate' | 'endDate' | 'specialNotes' | 'products'
>;

/**
 * Valores con los que arranca «Editar pedido». Lo que la solicitud no trae queda sin
 * definir (no como texto vacío): así, lo que no se toca no viaja al servidor.
 */
export function editableFields(request: CampaignRequest): Partial<RequestEdit> {
  return {
    title: request.title,
    startDate: request.startDate?.slice(0, 10),
    endDate: request.endDate?.slice(0, 10),
    specialNotes: request.specialNotes,
    products: [...(request.products || [])],
  };
}

/** Un producto del catálogo general, convertido a producto del pedido. */
export function toCampaignProduct(product: RepositoryProduct): CampaignProduct {
  return {
    name: product.desc_full_product?.toUpperCase() || '',
    price: product.sale_price || product.regular_price || 0,
    originalPrice: product.regular_price || undefined,
    unit: 'EA',
    imageUrl: product.url_image || '',
    description: product.brand || '',
  };
}
