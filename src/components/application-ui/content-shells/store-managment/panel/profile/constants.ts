import { BUSINESS_TYPE_META } from '@/components/audience/business-types';

/** Las tarjetas del perfil que se pueden abrir a editar, de a una por vez. */
export type SectionId =
  | 'contactos'
  | 'enlaces'
  | 'identidad'
  | 'ubicacion'
  | 'zona'
  | 'plan'
  | 'contratos'
  | 'pausas'
  | 'mensajeria'
  | 'kiosko';

/** Título de cada tarjeta: el que se lee en pantalla y en los avisos. */
export const SECTION_TITLE: Record<SectionId, string> = {
  contactos: 'Contactos',
  enlaces: 'Enlaces públicos',
  identidad: 'Identidad',
  ubicacion: 'Ubicación',
  zona: 'Zona sensible',
  plan: 'Plan y cobro',
  contratos: 'Contratos firmados',
  pausas: 'Pausas del servicio',
  mensajeria: 'Mensajería',
  kiosko: 'Tablet del kiosko',
};

/** Las pestañas del perfil: cada una muestra sus tarjetas. */
export const PROFILE_TABS = [
  { value: 'resumen', label: 'Resumen' },
  { value: 'datos', label: 'Datos' },
  { value: 'comercial', label: 'Comercial' },
  { value: 'accesos', label: 'Accesos y envío' },
] as const;

export type ProfileTab = (typeof PROFILE_TABS)[number]['value'];

export type Tone = 'success' | 'warning' | 'error' | 'neutral';

export type StoreStatus = 'active' | 'inactive' | 'suspended' | 'cancelled';

export const STATUS_META: Record<StoreStatus, { label: string; tone: Tone }> = {
  active: { label: 'Activa', tone: 'success' },
  inactive: { label: 'Inactiva', tone: 'neutral' },
  suspended: { label: 'Suspendida', tone: 'warning' },
  cancelled: { label: 'Cancelada', tone: 'error' },
};

export const statusMeta = (status?: string | null) =>
  STATUS_META[status as StoreStatus] ?? STATUS_META.inactive;

/** Cada estado guarda su motivo en una clave aparte; "Activa" no lleva motivo. */
export const STATUS_REASON_KEY: Partial<
  Record<StoreStatus, 'inactiveReason' | 'suspendedReason' | 'cancelContractReason'>
> = {
  inactive: 'inactiveReason',
  suspended: 'suspendedReason',
  cancelled: 'cancelContractReason',
};

/** Plan comercial. NO es el rubro: para eso está `BUSINESS_TYPE_LABEL`. */
export const TYPE_LABEL: Record<string, string> = { elite: 'Elite', basic: 'Basic', free: 'Free' };

/** Rubro del negocio. Sale del mismo mapa que usa el dashboard de audiencia. */
export const BUSINESS_TYPE_LABEL: Record<string, string> = Object.fromEntries(
  Object.entries(BUSINESS_TYPE_META).map(([key, meta]) => [key, meta.label])
);

export const MEMBERSHIP_LABEL: Record<string, string> = {
  semanal: 'Semanal',
  mensual: 'Mensual',
  especial: 'Especial',
  none: 'No paga',
};

export const PAYMENT_LABEL: Record<string, string> = {
  card: 'Tarjeta',
  check: 'Cheque',
  central_billing: 'Central Billing',
  quickbooks: 'QuickBooks',
  ach: 'ACH',
  wire: 'Wire',
  cash: 'Efectivo',
};

export const CREDIT_LABEL: Record<string, { label: string; tone: 'success' | 'warning' | 'error' }> =
  {
    ok: { label: 'Al día', tone: 'success' },
    delinquent: { label: 'Moroso', tone: 'warning' },
    suspended: { label: 'Suspendido', tone: 'error' },
  };

export const CONTACT_TYPE_LABEL: Record<string, string> = {
  manager: 'Gerente',
  owner: 'Dueño',
  secretary: 'Secretaria',
  assistant: 'Asistente',
  other: 'Otro',
};

export const KIOSK_STATUS: Record<string, { label: string; tone: 'success' | 'warning' | 'error' }> =
  {
    instalada: { label: 'Instalada', tone: 'success' },
    desinstalada: { label: 'Desinstalada', tone: 'error' },
    sin_instalar: { label: 'Sin instalar', tone: 'warning' },
  };

const PROVIDER_LABEL: Record<string, string> = {
  infobip: 'Infobip',
  twilio: 'Twilio',
  bandwidth: 'Bandwidth',
};

/**
 * Proveedor de mensajería tal como está guardado. Todo lo que no es Infobip ya
 * no existe: el scheduler salta las campañas de esas tiendas, así que se dice.
 */
export const providerMeta = (provider?: string | null) => {
  const key = String(provider || 'infobip').toLowerCase();
  return { label: PROVIDER_LABEL[key] ?? key, retired: key !== 'infobip' };
};

/** Centro del mapa cuando la tienda no tiene pin (Midtown, NYC): [lng, lat]. */
export const DEFAULT_MAP_CENTER: [number, number] = [-73.9857, 40.7484];
