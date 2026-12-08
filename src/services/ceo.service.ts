// services/ceo.service.ts — Tablero del CEO (campaign-service /ceo). Sólo lectura, salvo cargar la
// factura mensual de Infobip y los ajustes (metas del CEO y destinatarios del resumen semanal).
// Toda respuesta trae su fuente y la fecha en que se calculó.
import { api } from '@/libs/axios';

/* ══════════ Types ══════════ */
export interface CeoEnvelope<T> {
  asOf: string;
  source: string;
  data: T;
}

export type CeoScreen =
  | 'summary'
  | 'decisions'
  | 'stores'
  | 'costs'
  | 'audience'
  | 'rcs'
  | 'alerts';
export interface CeoAccess {
  screens: CeoScreen[];
  canLoadInvoices: boolean;
  /** Puede cambiar las metas y la lista del resumen semanal. */
  canEditSettings?: boolean;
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
  revenue: {
    campaign: number;
    optin: number;
    membership: number;
    messaging: number;
    total: number;
  };
  /**
   * Cuadre con QuickBooks: su "Total Income" del mes contra lo que cuenta el tablero
   * (facturas − notas de crédito) + cheques devueltos. `diff` = lo que QuickBooks registró
   * fuera de facturas.
   */
  quickbooks: { income: number; counted: number; returnedChecks: number; diff: number } | null;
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
  /** Cliente de QuickBooks al que se le factura pero no tiene tienda vinculada en el sistema. */
  unlinked?: boolean;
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
    unlinked: { customers: number; revenue: number };
    concentrationTop10: number;
    infobip: { provisional: boolean; unassignedCost: number; total: number } | null;
  };
}

/** Saldo abierto por antigüedad desde el vencimiento (los tramos de QuickBooks). */
export interface CeoAging {
  current: number;
  d30: number;
  d60: number;
  d90: number;
  over90: number;
}

export interface CeoMarginStore {
  id: string;
  name: string;
  plan: string;
  messages: number;
  /** Precio de sus campañas del mes según el sistema. */
  charged: number;
  billedMessaging: number;
  membership: number;
  infobipCost: number;
  /** charged − infobipCost (negativo: el precio no cubre el costo). */
  gap: number;
  /** 1 − costo ÷ precio. null = no se le cobra por campaña. */
  marginRate: number | null;
  /** Sólo si queda bajo costo: cuánto subir el precio para quedar en cero (0.25 = 25%). */
  increase: number | null;
}

export interface CeoDecisions {
  month: string;
  /** Margen de campañas por tienda. null = todavía no llegó el uso de Infobip de ese mes. */
  margins: {
    provisional: boolean;
    charged: number;
    cost: number;
    marginRate: number | null;
    /** Tiendas cuyo precio no cubre su costo, y cuánto suman. */
    below: number;
    belowTotal: number;
    /** Las de menor margen. */
    stores: CeoMarginStore[];
  } | null;
  /** Sólo para el mes en curso. */
  projection: {
    expected: number;
    low: number;
    high: number;
    share: number;
    soFar: number;
    through: number;
    estimated: boolean;
    previous: number | null;
    average: number | null;
  } | null;
  waste: {
    failed: { key: string; label: string; messages: number; cost: number }[];
    failedMessages: number;
    failedCost: number;
    dead: { phones: number; messages: number; cost: number } | null;
    duplicates: { phones: number; messages: number; campaigns: number; cost: number };
    total: number;
    at: string | null;
  } | null;
  receivables: {
    total: number;
    buckets: CeoAging;
    invoices: number;
    debtors: {
      id: string;
      name: string;
      unlinked: boolean;
      balance: number;
      invoices: number;
      oldestDays: number;
      buckets: CeoAging;
    }[];
  };
  rcs: {
    mmsUnit: number;
    rcsUnit: number;
    /** +0.49 = el RCS cuesta 49% más que el MMS por mensaje. */
    difference: number;
    mmsMessages: number;
    rcsDelivered: number;
    unitsPerRcs: number;
    extraCost: number;
    provisional: boolean;
    seenRate: number | null;
  } | null;
  retention: {
    series: {
      month: string;
      billed: number;
      membership: number;
      added: number;
      lost: number | null;
    }[];
    lost: { id: string; name: string; lastMonth: string; lostAt: string; avgMonthly: number }[];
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

export type CeoGoalKey = 'revenue' | 'cost' | 'margin' | 'audience';

/** Una meta del CEO contra lo real del mes. */
export interface CeoGoalRow {
  key: CeoGoalKey;
  label: string;
  /** sum = se acumula en el mes; cap = tope (conviene quedar abajo); level = nivel. */
  kind: 'sum' | 'cap' | 'level';
  unit: 'usd' | 'count';
  goal: number;
  actual: number | null;
  /** Sólo el costo del mes en curso: su cierre proyectado. */
  projected: number | null;
  /** actual ÷ meta. */
  progress: number | null;
  /** null = el mes va en curso y todavía no se sabe. */
  met: boolean | null;
}

export interface CeoSettings {
  goals: Record<CeoGoalKey, number | null>;
  weeklyRecipients: string[];
  /** Lunes de cierre de la última semana enviada (AAAA-MM-DD). */
  weeklySentFor: string | null;
  weeklySentAt: string | null;
}

export interface CeoAlert {
  level: 'bad' | 'warn' | 'info';
  code: string;
  /** Pantalla donde está el detalle. */
  screen?: CeoScreen;
  text: string;
  rule: string;
}

export interface CeoCard {
  value: number | null;
  change: number | null;
  /** Promedio de los 3 meses anteriores y el cambio contra él (en RCS, en puntos). */
  avg3?: number | null;
  vsAvg3?: number | null;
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
  /** Sólo las metas cargadas. */
  goals?: CeoGoalRow[];
  inProgress?: boolean;
}

/** Lo que va de la semana o del mes contra el mismo tramo de los 3 periodos anteriores. */
export type CeoPacePeriod = 'week' | 'month';
export interface CeoPaceKpi {
  key: 'revenue' | 'collected' | 'messages' | 'campaigns' | 'sendingStores' | 'newContacts';
  label: string;
  unit: 'usd' | 'count';
  source: string;
  value: number;
  /** Hace 1, 2 y 3 periodos, al mismo tramo. */
  before: number[];
  avg3: number;
  threeAgo: number;
  vsAvg3: number | null;
  vs3Ago: number | null;
}
export interface CeoPace {
  period: CeoPacePeriod;
  today: string;
  /** En curso, hace 1, 2 y 3: días de Nueva York (AAAA-MM-DD), `to` incluido. */
  windows: { from: string; to: string }[];
  kpis: CeoPaceKpi[];
}

/** noPayments: no pagó nada · growing: paga menos de lo facturado · stuck: arrastra deuda vieja · clearing: al día. */
export type CeoDebtStatus = 'noPayments' | 'growing' | 'stuck' | 'clearing';
export interface CeoDebtor {
  id: string;
  name: string;
  unlinked: boolean;
  balance: number;
  overdue: number;
  invoices: number;
  oldestDays: number;
  weeks: number;
  /** Semanas de facturación que debe (2 = va dos semanas atrasada). */
  weeksBehind: number | null;
  /** null = cliente de QuickBooks sin tienda vinculada. */
  flow: {
    billed: number;
    paid: number;
    billedWeekly: number;
    paidWeekly: number;
    netWeekly: number;
    oldDebt: number;
    status: CeoDebtStatus;
    trapped: boolean;
  } | null;
}
export interface CeoCollections {
  total: number;
  overdue: number;
  /** % de la cartera con más de `graceDays` de vencida. */
  overdueRate: number | null;
  stores: number;
  lateStores: number;
  lateStoresRate: number | null;
  manyWeeks: number;
  bigDebt: number;
  flagged: number;
  trapped: { stores: number; balance: number; growingWeekly: number };
  thresholds: {
    manyWeeks: number;
    bigDebt: number;
    flowWeeks: number;
    graceDays: number;
    payLagDays: number;
  };
  debtors: CeoDebtor[];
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

/** Teléfono vinculado a la app del CEO (APK). La llave sólo viaja una vez, al vincular. */
export interface CeoAppDevice {
  id: string;
  name: string;
  createdAt: string;
  createdBy: string;
  expiresAt: string;
  revokedAt: string | null;
}

/** Lo que lleva el QR de vinculación (la app lo valida con v === 1). */
export interface CeoAppPairing {
  v: 1;
  api: string;
  token: string;
  name: string;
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
  decisions: (month: string) => get<CeoDecisions>('/decisions', { month }),
  stores: (month: string) => get<CeoStores>('/stores', { month }),
  costs: (year: number) => get<CeoCosts>('/costs', { year }),
  audience: (year: number) => get<CeoAudience>('/audience', { year }),
  rcs: (month: string) => get<CeoRcs>('/rcs', { month }),
  alerts: (month: string) => get<{ month: string; alerts: CeoAlert[] }>('/alerts', { month }),
  /** Sin mes: siempre "hoy". */
  pace: (period: CeoPacePeriod) => get<CeoPace>('/pace', { period }),
  collections: () => get<CeoCollections>('/collections'),
  saveInfobipInvoice: async (invoice: InfobipInvoiceInput): Promise<void> => {
    await api.post(`${BASE}/infobip-invoices`, invoice);
  },
  settings: () => get<CeoSettings>('/settings'),
  saveSettings: async (
    patch: Partial<Pick<CeoSettings, 'goals' | 'weeklyRecipients'>>
  ): Promise<CeoEnvelope<CeoSettings>> => (await api.put(`${BASE}/settings`, patch)).data,
  /** El correo semanal tal como saldría hoy. */
  weeklyPreview: () => get<{ subject: string; html: string }>('/weekly-summary/preview'),
  sendWeeklySummary: async (): Promise<CeoEnvelope<{ sent: number; to: string[] }>> =>
    (await api.post(`${BASE}/weekly-summary/send`)).data,

  /* App del CEO (auth-service): vincular por QR, listar y revocar teléfonos. Sólo admin. */
  appDevices: async (): Promise<CeoAppDevice[]> =>
    (await api.get('/auth/ceo-app/devices')).data.devices,
  pairAppDevice: async (name: string): Promise<{ device: CeoAppDevice; token: string }> =>
    (await api.post('/auth/ceo-app/devices', { name })).data,
  revokeAppDevice: async (id: string): Promise<void> => {
    await api.delete(`/auth/ceo-app/devices/${encodeURIComponent(id)}`);
  },
};
