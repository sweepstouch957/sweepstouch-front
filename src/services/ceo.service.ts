// services/ceo.service.ts — Tablero del CEO (campaign-service /ceo). Sólo lectura, salvo cargar la
// factura mensual de Infobip. Toda respuesta trae su fuente y la fecha en que se calculó.
import { api } from '@/libs/axios';

/* ══════════ Types ══════════ */
export interface CeoEnvelope<T> {
  asOf: string;
  source: string;
  data: T;
}

export type CeoScreen = 'summary' | 'stores' | 'costs' | 'audience' | 'rcs' | 'alerts';
export interface CeoAccess {
  screens: CeoScreen[];
  canLoadInvoices: boolean;
  /** Último mes cerrado (AAAA-MM): el mes en curso va incompleto. */
  defaultMonth: string;
}

/** RCS = uso real de Infobip (no separa texto de imagen); RCS_TEXT / RCS_MEDIA = factura o estimado. */
export type CeoChannel = 'SMS' | 'MMS' | 'RCS' | 'RCS_TEXT' | 'RCS_MEDIA' | 'OTHER' | 'FIXED';
export interface CeoChannelCost {
  channel: CeoChannel;
  messages: number;
  cost: number;
  costPerMessage: number | null;
}

export interface CeoMonthCost {
  /** true = no hay factura: volumen del mes × tarifas oficiales. */
  estimated: boolean;
  /** Uso real de Infobip de un mes que Infobip todavía no cerró (cierra el día 5 del siguiente). */
  provisional?: boolean;
  source: string;
  total: number;
  messages: number;
  /** null = la factura se cargó sólo con el total. */
  channels: CeoChannelCost[] | null;
  minimum: { minimum: number; smsMmsCost: number; progress: number; met: boolean } | null;
  note: string;
}

export interface CeoOptin {
  messages: number;
  mms: number;
  sms: number;
  cost: number | null;
  revenue: number;
  margin: number | null;
  costPerOptin: number | null;
  revenuePerOptin: number | null;
}

export interface CeoCostMonth {
  month: string;
  inProgress: boolean;
  cost: CeoMonthCost | null;
  revenue: { campaign: number; optin: number; membership: number; messaging: number };
  margin: number | null;
  perMessage: { price: number; cost: number; margin: number } | null;
  /** En meses con factura: cuánto se habría desviado el estimado (diff −0.027 = 2.7% abajo). */
  accuracy: { estimated: number; invoice: number; diff: number } | null;
  /** Con factura y uso de Infobip: cuánto difiere el uso de la factura. */
  usageCheck: { usage: number; invoice: number; diff: number } | null;
  optin: CeoOptin;
  campaignsSent: number;
}

export interface CeoRates {
  fromMonth: string;
  invoiceNumber: string;
  perMessage: Partial<Record<CeoChannel, number>>;
  fixedMonthly: number;
  /** Segmentos promedio por SMS, medidos en la factura detallada. */
  segmentsPerSms: number;
}

export interface CeoCosts {
  year: number;
  months: CeoCostMonth[];
  rates: CeoRates | null;
  channelLabels: Record<CeoChannel, string>;
  invoicesLoaded: { month: string; invoiceNumber: string; total: number; detailed: boolean }[];
  nextInvoiceMissing: string;
}

export interface CeoRevenue {
  campaign: number;
  membership: number;
  optin: number;
  newAccount: number;
  other: number;
  total: number;
}

export interface CeoStoreRow {
  id: string;
  name: string;
  plan: string;
  enabled: boolean;
  isNew: boolean;
  messages: number;
  campaigns: number;
  optins: number;
  contacts: number;
  charged: number;
  revenue: CeoRevenue;
  /** Costo real de Infobip de la tienda (uso por su número); null = todavía no hay uso del mes. */
  infobipCost: number | null;
  /** Facturado por campañas y opt-ins − costo de Infobip. */
  messagingMargin: number | null;
  previousAvg: number;
  change: number | null;
  atRisk: boolean;
  active: boolean;
}

export interface CeoStores {
  month: string;
  rows: CeoStoreRow[];
  totals: {
    revenue: CeoRevenue;
    messages: number;
    activeStores: number;
    atRisk: number;
    newStores: number;
    concentrationTop10: number;
    infobip: { provisional: boolean; unassignedCost: number; total: number } | null;
  };
}

export interface CeoAudienceMonth {
  month: string;
  total: number;
  active: number | null;
  signups: number;
  deactivated: number;
  churnRate: number;
  approximate: boolean;
}

export interface CeoAudience {
  year: number;
  total: number;
  active: number;
  activeShare: number;
  senderStores: number;
  series: CeoAudienceMonth[];
  byPlan: { plan: string; stores: number; contacts: number }[];
  stores: { id: string; name: string; plan: string; contacts: number }[];
  goal: number | null;
}

export interface CeoCampaignRow {
  id: string;
  title: string;
  store: string;
  date: string;
  type: string;
  channel: string;
  audience: number;
  sent: number;
  delivered: number | null;
  deliveryRate: number | null;
  rcsDelivered: number | null;
  seen: number | null;
  seenRate: number | null;
  fallback: number | null;
  clicks: number | null;
  conversion: number | null;
  infobipCost: number | null;
  charged: number;
}

export interface CeoRcs {
  month: string;
  hasDetail: boolean;
  detailAt: string | null;
  summary: {
    messages: number;
    share: number;
    rcs: {
      attempted: number;
      delivered: number;
      seen: number;
      fallback: number;
      failed: number;
      imageParts: number;
    };
    seenRate: number | null;
    channels: {
      channel: string;
      messages: number;
      delivered: number;
      deliveryRate: number | null;
    }[];
  } | null;
  adoption: {
    month: string;
    messages: number;
    rcsDelivered: number;
    share: number;
    partialFrom: string | null;
  }[];
  campaigns: CeoCampaignRow[];
  agents: { sharedSender: boolean; verifiedStores: number | null };
  rcsRates: { text: number | null; media: number | null; mms: number | null } | null;
}

export interface CeoAlert {
  level: 'bad' | 'warn' | 'info';
  code: string;
  text: string;
  rule: string;
}

export interface CeoCard {
  value: number | null;
  change: number | null;
  source: string;
  estimated: boolean;
  cost?: number | null;
  total?: number;
}

export interface CeoSummary {
  month: string;
  cards: { revenue: CeoCard; margin: CeoCard; audience: CeoCard; rcs: CeoCard };
  alerts: CeoAlert[];
  alertsTotal: number;
}

export interface InfobipInvoiceLine {
  label: string;
  channel: CeoChannel;
  kind: 'message' | 'operator_fee' | 'fixed' | 'one_time';
  direction: 'MT' | 'MO' | '';
  quantity: number;
  total: number;
}

export interface InfobipInvoiceInput {
  month: string;
  invoiceNumber?: string;
  total: number;
  messages?: number;
  lines?: InfobipInvoiceLine[];
  note?: string;
}

/* ══════════ API ══════════ */
const BASE = '/campaigns/ceo';
const get = async <T>(
  path: string,
  params?: Record<string, string | number>
): Promise<CeoEnvelope<T>> => {
  const { data } = await api.get(`${BASE}${path}`, { params });
  return data;
};

export const ceoService = {
  access: async (): Promise<CeoAccess> => (await api.get(`${BASE}/access`)).data,
  summary: (month: string) => get<CeoSummary>('/summary', { month }),
  stores: (month: string) => get<CeoStores>('/stores', { month }),
  costs: (year: number) => get<CeoCosts>('/costs', { year }),
  audience: (year: number) => get<CeoAudience>('/audience', { year }),
  rcs: (month: string) => get<CeoRcs>('/rcs', { month }),
  alerts: (month: string) => get<{ month: string; alerts: CeoAlert[] }>('/alerts', { month }),
  saveInfobipInvoice: async (invoice: InfobipInvoiceInput): Promise<void> => {
    await api.post(`${BASE}/infobip-invoices`, invoice);
  },
};
