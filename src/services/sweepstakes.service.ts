// services/sweeptakeService.ts
import { api } from '@/libs/axios';
import type { AxiosResponse } from 'axios';

/* ===================== PARTICIPANTS ===================== */

export interface RegisterParticipantPayload {
  sweepstakeId: string;
  customerPhone: string;
  storeId: string;
  createdBy?: string;
  method?: 'qr' | 'tablet' | 'pinpad' | 'web' | 'referral' | 'promotor';
}

export interface FilterParams {
  promotorId?: string;
  startDate: string;
  endDate: string;
  storeId?: string;
  method?: 'qr' | 'tablet' | 'pinpad' | 'web' | 'referral' | 'promotor';
  sweepstakeId?: string;
}

export interface FilterPromotors {
  startDate: string;
  endDate: string;
  storeIds?: string[];
}

export interface Pagination {
  page: number;
  limit: number;
}

/* ===================== CHECKLIST TYPES ===================== */

export type ChecklistStepKey =
  | 'clientBrief'
  | 'designAssets'
  | 'optinMedia'
  | 'storeInfra'
  | 'physicalMaterials'
  | 'campaignSend'
  | 'monitoring';

export interface ChecklistStep {
  done?: boolean;
  doneAt?: string;
  doneBy?: string;
  owner?: string;
  etaHours?: number;
  notes?: string;
  confirmationLink?: string;
}

export interface Checklist {
  clientBrief?: ChecklistStep;
  designAssets?: ChecklistStep;
  optinMedia?: ChecklistStep;
  storeInfra?: ChecklistStep;
  physicalMaterials?: ChecklistStep;
  campaignSend?: ChecklistStep;
  monitoring?: ChecklistStep;
}

/* ===================== STORES BY SWEEPSTAKE TYPES ===================== */

export interface StoreSweepstake {
  storeId: string;
  storeName: string;
  storeType?: 'elite' | 'basic' | 'free';
  storeImage: string;
  storeCustomerCount: number;
  totalParticipations: number;
}

export interface StoreSweepstakeResponse {
  total: number;
  page: number;
  limit: number;
  data: StoreSweepstake[];
}

/* ===================== SWEEPSTAKES TYPES ===================== */

export interface Sweepstakes {
  id: string;
  _id?: string;
  name: string;
  participants: number;
  stores: number;
  startDate: string;
  endDate: string;
  status: string;
  image: string;
  description?: string;
  winnersCount?: number;
  hasQr?: boolean;
  participationMessage?: string;
  rules?: string;
  checklist?: Checklist;
  checklistProgress?: number;
  prize?: Prize[] | string[];
  hasOptinLink?: boolean;
  confirmationLink?: string | null;
  createdAt?: string;
  // Branding fields (optional)
  bannerDesktop?: string;
  bannerMobile?: string;
  kioskBannerLandscape?: string;
  kioskBannerPortrait?: string;
  mainColor?: string;
  secondaryColor?: string;
  /** RCS que le cae al participante al registrarse en la web (reemplaza al SMS). */
  confirmationRcs?: ConfirmationRcs;
}

export interface ConfirmationRcs {
  enabled: boolean;
  imageUrl?: string;
  title?: string;
  /** Admite {name} {code} {referralCode}. */
  text?: string;
  buttonText?: string;
  /** success = el botón abre su página de éxito con el QR (vale en otro navegador); url = buttonUrl. */
  buttonAction?: 'success' | 'url';
  buttonUrl?: string;
}

/** ===== Audience Windows ===== */
export interface AudienceWindowResponse {
  storeId: string;
  dateRange: { startDate: string; endDate: string };
  audience: { initial: number; final: number; delta: number; newInRange: number };
  byWeekday: Array<{ label: string; total: number }>;
  byDay: Array<{ date: string; total: number }>;
}

/** ===== Sample phones =====
 * Ajusta campos según tu endpoint real si devuelve más data.
 */
export interface ParticipantPhoneSample {
  phone: string;
  createdAt?: string;
  storeId?: string;
}

/** ===== Count by sweepstake ===== */
export interface SweepstakeRegistrationsCountResponse {
  sweepstakeId: string;
  totalRegistrations: number;
}

/* ===================== SWEEPSTAKES CLIENT ===================== */

/** Exported participant row (for Excel) */
/** Rol elegido en el modal NSA. Solo se llena si el sweepstake tiene optinType 'nsa'. */
export type NsaRole = 'owner_manager' | 'seller_brand';

export const NSA_ROLE_LABEL: Record<NsaRole, string> = {
  owner_manager: 'Owner / Manager',
  seller_brand: 'Seller / Brand',
};

export interface ExportedParticipant {
  phone: string;
  method: string;
  isNewUser: boolean;
  registeredAt: string;
  participantNumber: number | null;
  coupon: string | null;
  nsaRole?: NsaRole | null;
}

export interface DailyMetric {
  date: string;
  total: number;
  newUsers: number;
  existingUsers: number;
  methodBreakdown: Record<string, number>;
}

export interface StoreMetricsResponse {
  storeId: string;
  storeInfo: any | null;
  metrics: {
    total: number;
    newUsers: number;
    existingUsers: number;
    byMethod: Record<string, number>;
    bySweepstake: Record<string, number>;
    recentParticipations: any[];
  };
  participants: any[];
}

/* ===================== AUDIENCE TYPES ===================== */

/** /audience/by-store row */
export interface AudienceStoreRow {
  storeId: string;
  storeName: string;
  storeImage: string;
  storeType: string;
  active: boolean;
  customerCount: number;
  tabletStatus: string;
  dailyAverage: number;
  totalContacts30d: number;
  daysWithData: number;
  activationDaysExcluded: number;
  yesterday: {
    date: string;
    total: number;
    newUsers: number;
    existingUsers: number;
    deltaVsAverage: number;
    aboveAverage: boolean;
  };
  byMethod: Record<string, number>;
  lastCalculatedAt: string | null;
}

export interface AudienceByStoreResponse {
  success: boolean;
  count: number;
  data: AudienceStoreRow[];
  generatedAt: string;
}

/** /audience/daily-total */
export interface AudienceDailyTotalResponse {
  success: boolean;
  date: string;
  today: {
    total: number;
    newUsers: number;
    existingUsers: number;
    byMethod: Record<string, number>;
  };
  comparisons: {
    vsYesterday: { total: number; delta: number; deltaPercent: number };
    vsLastWeek: { total: number; delta: number; deltaPercent: number };
  };
  topStores: Array<{
    storeId: string;
    storeName: string;
    storeImage: string;
    count: number;
    newUsers: number;
  }>;
  activeStoresCount: number;
  generatedAt: string;
}

/** /audience/stores-status */
export interface ActiveStoreStatusRow {
  storeId: string;
  storeName: string;
  storeImage: string;
  storeType: string;
  customerCount: number;
  tabletStatus: string;
  tabletQuantity: number;
  tabletDate: string | null;
  lastParticipation: string | null;
  lastMethod: string | null;
  hoursSinceLastActivity: number;
  todayContacts: number;
  dailyAverage: number;
  status: 'ok' | 'offline' | 'no_data_today' | 'below_average';
  alerts: {
    offline: boolean;
    noDataToday: boolean;
    belowAverage: boolean;
  };
}

export interface ActiveStoresStatusResponse {
  success: boolean;
  summary: {
    totalActive: number;
    online: number;
    offline: number;
    noDataToday: number;
    belowAverage: number;
  };
  data: ActiveStoreStatusRow[];
  generatedAt: string;
}

/** /audience/history */
export interface AudienceWeeklySnapshot {
  year: number;
  week: number;
  weekStart: string;
  weekEnd: string;
  total: number;
  newUsers: number;
  existingUsers: number;
  dailyAvg: number;
  byMethod: Record<string, number>;
}

export interface AudienceHistoryResponse {
  success: boolean;
  storeId: string;
  storeInfo: any | null;
  weeks: number;
  totalWeeksReturned: number;
  trend: {
    firstWeekTotal: number;
    lastWeekTotal: number;
    growthPercent: number;
  } | null;
  data: AudienceWeeklySnapshot[];
  generatedAt: string;
}



export class SweepstakesClient {
  /* ------------ Participants ------------ */
  async registerParticipant(data: RegisterParticipantPayload): Promise<AxiosResponse> {
    return api.post('/sweepstakes/participants/register', data);
  }

  async getParticipants(sweepstakeId: string, storeId?: string): Promise<any[]> {
    const res = await api.get(`/sweepstakes/${sweepstakeId}/participants`, {
      params: storeId ? { storeId } : {},
    });
    return res.data;
  }

  async getSweepstakesParticipantCount(): Promise<number> {
    const res = await api.get(`/sweepstakes/participants/count`);
    return res.data.total;
  }

  async getParticipantsByPromotor(filters: FilterParams): Promise<any> {
    const res = await api.get('/sweepstakes/participants/by-promotor', { params: filters });
    return res.data;
  }

  async getRegistrationsByStore(filters: FilterParams): Promise<any> {
    const res = await api.get('/sweepstakes/participants/metrics', { params: filters });
    return res.data;
  }

  /* --------------- Stores --------------- */
  async getStoresBySweepstkes(id: string): Promise<any[]> {
    const res = await api.get(`/sweepstakes/${id}/stores`);
    return res.data;
  }

  async getStoresBySweepstkesFiltered(
    id: string,
    filters?: { page?: number; limit?: number; sortBy?: string; sortOrder?: 'asc' | 'desc' }
  ): Promise<any> {
    const res = await api.get(`/sweepstakes/${id}/stores`, { params: filters });
    return res.data;
  }

  /* ------------- Promotors -------------- */
  async getSweepstakesPromotors(filters: FilterPromotors): Promise<any> {
    const res = await api.get('/sweepstakes/participants/audit', { params: filters });
    return res.data;
  }

  async getMonthlyParticipants(year: number = 2026): Promise<any> {
    const res = await api.get('/sweepstakes/participants/reports', {
      params: { year },
    });
    return res.data;
  }

  // Audiencia por día / semana / mes. Respuesta: { totals, series: [{ key, newCustomers, existingCustomers, total }] }
  async getParticipantsSeries(params: {
    granularity: 'day' | 'week' | 'month';
    from?: string;
    to?: string;
    storeId?: string;
  }): Promise<any> {
    const res = await api.get('/sweepstakes/participants/reports/series', { params });
    return res.data;
  }

  async getSweepstakes(filters?: { status?: string; name?: string }): Promise<Sweepstakes[]> {
    const res = await api.get('/sweepstakes', { params: filters });
    return res.data;
  }

  async getPaginatedSweepstakes(filters?: { status?: string; name?: string; q?: string; page?: number; limit?: number; sortBy?: string; sortOrder?: 'asc' | 'desc'; createdFrom?: string; createdTo?: string; endFrom?: string; endTo?: string; }): Promise<{ data: Sweepstakes[]; total: number; page: number; limit: number; }> {
    const res = await api.get('/sweepstakes', { params: filters });
    return res.data;
  }

  async getSweepstakeById(id: string): Promise<Sweepstakes> {
    const res = await api.get(`/sweepstakes/${id}`);
    return res.data;
  }

  async getSweepstakeByStoreId(storeId: string, showParticipants = false): Promise<Sweepstakes> {
    const res = await api.get(`/sweepstakes/active/${storeId}`, {
      params: showParticipants ? { showParticipants: true } : {},
    });
    return res.data;
  }

  async createSweepstake(data: any): Promise<Sweepstakes> {
    const res = await api.post('/sweepstakes', data);
    return res.data;
  }

  async updateSweepstake(id: string, data: any): Promise<Sweepstakes> {
    const res = await api.patch(`/sweepstakes/${id}`, data);
    return res.data;
  }

  async reasignSweepstake(
    originalSweepstakeId: string,
    storeId: string,
    newSweepstakeId: string
  ): Promise<Sweepstakes> {
    const res = await api.post(`/sweepstakes/reassign-store`, {
      originalSweepstakeId,
      storeId,
      newSweepstakeId,
    });
    return res.data;
  }

  /* -------- Checklist & Count ----- */
  async patchChecklistStep(
    sweepstakeId: string,
    step: ChecklistStepKey,
    body: Partial<ChecklistStep>
  ): Promise<{
    success: boolean;
    checklist: Checklist;
    checklistProgress: number;
    confirmationLink: string | null;
  }> {
    const res = await api.patch(`/sweepstakes/${sweepstakeId}/checklist/${step}`, body);
    return res.data;
  }

  async getChecklistProgress(sweepstakeId: string): Promise<{
    totalSteps: number;
    completed: number;
    progressPercent: number;
    checklist: Checklist;
  }> {
    const res = await api.get(`/sweepstakes/${sweepstakeId}/checklist/progress`);
    return res.data;
  }

  async getSweepstakeCount(): Promise<number> {
    const res = await api.get('/sweepstakes/count');
    return res.data.total ?? 0;
  }

  /* ====== Audience Windows por tienda ======
     GET /sweepstakes/participants/audience-windows/:storeId?startDate=ISO&endDate=ISO
  */
  async getAudienceWindows(
    storeId: string,
    startISO: string,
    endISO: string
  ): Promise<AudienceWindowResponse> {
    const res = await api.get(`/sweepstakes/participants/audience-windows/${storeId}`, {
      params: { startDate: startISO, endDate: endISO },
    });
    return res.data as AudienceWindowResponse;
  }

  /* ====== NUEVO: Sample phones ======
     GET /sweepstakes/participants/:sweepstakeId/participants/sample-phones?storeId=...
  */
  async getParticipantsSamplePhones(
    sweepstakeId: string,
    storeId?: string
  ): Promise<ParticipantPhoneSample[]> {
    const res = await api.get<ParticipantPhoneSample[]>(
      `/sweepstakes/participants/${sweepstakeId}/participants/sample-phones`,
      { params: storeId ? { storeId } : {} }
    );

    return res.data;
  }

  /* ====== NUEVO: Count by sweepstake ======
     GET /sweepstakes/participants/count-by-sweepstake?sweepstakeId=...&...
  */
  async getSweepstakeRegistrationsCount(params: {
    sweepstakeId: string;
    startDate?: string;
    endDate?: string;
    promotorId?: string;
    method?: 'qr' | 'pinpad' | 'tablet' | 'web' | 'referral' | 'promotor';
  }): Promise<SweepstakeRegistrationsCountResponse> {
    const res = await api.get<SweepstakeRegistrationsCountResponse>(
      '/sweepstakes/participants/count-by-sweepstake',
      { params }
    );

    return res.data;
  }
  /* ====== Export participants (for Excel download) ======
     GET /sweepstakes/participants/export?storeId=&sweepstakeId=&startDate=&endDate=
  */
  async exportParticipants(params: {
    storeId?: string;
    sweepstakeId?: string;
    startDate?: string;
    endDate?: string;
    // isNsa: el backend avisa si el sweepstake es optinType 'nsa' para mostrar/exportar
    // la columna Owner/Seller solo cuando aplica.
  }): Promise<{ total: number; rows: ExportedParticipant[]; isNsa?: boolean }> {
    const res = await api.get('/sweepstakes/participants/export', { params });
    return res.data;
  }

  /* ====== Store-level metrics for a sweepstake ======
     GET /sweepstakes/metrics/participants/store/:storeId
  */
  async getStoreMetrics(
    storeId: string,
    params?: { startDate?: string; endDate?: string; method?: string; sweepstakeId?: string }
  ): Promise<StoreMetricsResponse> {
    const res = await api.get(`/sweepstakes/metrics/participants/store/${storeId}`, { params });
    return res.data;
  }

  /* ====== Daily metrics ======
     GET /sweepstakes/metrics/participants/daily
  */
  async getDailyMetrics(params?: {
    storeId?: string;
    sweepstakeId?: string;
    days?: number;
  }): Promise<{ dailyMetrics: DailyMetric[]; period: { startDate: string; endDate: string; days: number } }> {
    const res = await api.get('/sweepstakes/metrics/participants/daily', { params });
    return res.data;
  }

  /* ====== CEO Dashboard ======
     GET /sweepstakes/metrics/ceo-dashboard
  */
  async getCeoDashboard(params?: {
    startDate?: string;
    endDate?: string;
    status?: string;
    method?: string;
  }): Promise<{ success: boolean; data: any[]; globalTrend?: any[]; globalMethods?: any[] }> {
    const res = await api.get('/sweepstakes/metrics/ceo-dashboard', { params });
    return res.data;
  }

  /* ====== Audience: By Store (Daniela) ======
     GET /sweepstakes/audience/by-store
  */
  async getAudienceByStore(params?: {
    storeId?: string;
    sweepstakeId?: string;
  }): Promise<AudienceByStoreResponse> {
    const res = await api.get('/sweepstakes/audience/by-store', { params });
    return res.data;
  }

  /* ====== Audience: Daily Total (Carolina) ======
     GET /sweepstakes/audience/daily-total
  */
  async getAudienceDailyTotal(): Promise<AudienceDailyTotalResponse> {
    const res = await api.get('/sweepstakes/audience/daily-total');
    return res.data;
  }

  /* ====== Audience: Active Stores Status (Katherin) ======
     GET /sweepstakes/audience/stores-status
  */
  async getActiveStoresStatus(): Promise<ActiveStoresStatusResponse> {
    const res = await api.get('/sweepstakes/audience/stores-status');
    return res.data;
  }

  /* ====== Audience: History (Juan Carlos / Paola) ======
     GET /sweepstakes/audience/history
  */
  async getAudienceHistory(params?: {
    storeId?: string;
    weeks?: number;
  }): Promise<AudienceHistoryResponse> {
    const res = await api.get('/sweepstakes/audience/history', { params });
    return res.data;
  }

  /* ====== Event stores (NSA, tradeshows) ======
     POST /sweepstakes/:id/event-store — crea la tienda del evento y la engancha.
  */
  async createEventStore(sweepstakeId: string, data: CreateEventStoreDto) {
    const res = await api.post(`/sweepstakes/${sweepstakeId}/event-store`, data);
    return res.data as { success: boolean; store: EventStoreRow['store'] };
  }

  /* GET /sweepstakes/event-stores?days=30 — totales, serie diaria y filas */
  async listEventStores(days = 30): Promise<EventStoresResponse> {
    const res = await api.get('/sweepstakes/event-stores', { params: { days } });
    return res.data;
  }

  /* PATCH /sweepstakes/event-stores/:storeId/parent — tienda del vendor dueña del evento (null desliga) */
  async setEventStoreParent(eventStoreId: string, parentStoreId: string | null) {
    const res = await api.patch(`/sweepstakes/event-stores/${eventStoreId}/parent`, { parentStoreId });
    return res.data as { success: boolean };
  }
}

export const sweepstakesClient = new SweepstakesClient();

/* ===================== EVENT STORES ===================== */

/**
 * Tienda que existe sólo para un evento (NSA, tradeshows). Los números que caen
 * ahí son dueños de súper y proveedores, no consumidores: no reciben campañas y
 * `store/filter` las esconde de todos los listados normales.
 */
export interface CreateEventStoreDto {
  /** Nombre de la tienda nueva. No hace falta si se manda `storeId`. */
  name?: string;
  address?: string;
  zipCode?: string;
  email?: string;
  phoneNumber?: string;
  /** Adopta una tienda que ya existe en vez de crear una: la marca como evento. */
  storeId?: string;
  /** Tienda del vendor dueña del evento: lo ve en su panel con números en vivo. */
  parentStoreId?: string;
}

export interface EventStoreRow {
  store: {
    _id: string;
    name: string;
    slug: string;
    address?: string;
    zipCode?: string;
    active?: boolean;
    genericOptinLink?: string;
    genericQr?: { secureUrl?: string };
    createdAt?: string;
    parentStoreId?: string | null;
  };
  /** Tienda del vendor que ve este evento en su panel. */
  parentStore: { _id: string; name: string; slug?: string } | null;
  sweepstake: {
    _id: string;
    name: string;
    status: string;
    optinType?: string;
    startDate?: string;
    endDate?: string;
    confirmationLink?: string;
    image?: string;
  } | null;
  participants: number;
  newUsers: number;
  existingUsers: number;
  ownerManager: number;
  sellerBrand: number;
  /** Sólo se llena en sorteos NSA: participantes que nunca eligieron rol. */
  noRole: number;
  lastRegisteredAt: string | null;
}

export interface EventStoreTotals {
  eventos: number;
  activos: number;
  numeros: number;
  nuevos: number;
  existentes: number;
  ownerManager: number;
  sellerBrand: number;
}

export interface EventStoreDailyPoint {
  date: string;
  total: number;
  nuevos: number;
  existentes: number;
}

export interface EventStoresResponse {
  totals: EventStoreTotals;
  daily: EventStoreDailyPoint[];
  rows: EventStoreRow[];
}

/* ===================== PUBLIC RAFFLE DRAW (server-safe) =====================
   Usado por la página pública /sweepstakes/[id]/draw (server component).
   fetch plano con cache: 'no-store' y null-on-error: NO debe lanzar para que
   la página pueda renderizar con datos de respaldo. */

function getPublicApiUrl(path: string): string | null {
  const base = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/+$/, '');
  if (!base) return null;
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}

async function getPublicJson<T>(path: string): Promise<T | null> {
  const url = getPublicApiUrl(path);
  if (!url) return null;

  try {
    const response = await fetch(url, {
      cache: 'no-store',
      headers: {
        'x-app-id': 'panel',
      },
    });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export function getPublicSweepstakeById<T>(id: string): Promise<T | null> {
  return getPublicJson<T>(`/sweepstakes/${id}`);
}

export function getPublicParticipantSamplePhones<T>(id: string): Promise<T | null> {
  return getPublicJson<T>(`/sweepstakes/participants/${id}/participants/sample-phones`);
}

/* ===================== PRIZES ===================== */

export interface Prize {
  _id?: string;
  name: string;
  description?: string;
  image?: string;
  value?: number;
  details?: string;
  createdAt?: string;
  updatedAt?: string;
}

export class PrizesClient {
  async createPrize(data: Prize): Promise<Prize> {
    const res = await api.post('/sweepstakes/prizes/', data);
    return res.data;
  }

  async getPrizes(): Promise<Prize[]> {
    const res = await api.get('/sweepstakes/prizes/list');
    return res.data;
  }

  async getPrizeById(id: string): Promise<Prize> {
    const res = await api.get(`/sweepstakes/prizes/list/${id}`);
    return res.data;
  }

  async updatePrize(id: string, data: Partial<Prize>): Promise<Prize> {
    const res = await api.patch(`/sweepstakes/prizes/${id}`, data);
    return res.data;
  }

  async deletePrize(id: string): Promise<{ success: boolean }> {
    const res = await api.delete(`/sweepstakes/prizes/${id}`);
    return res.data;
  }
}


/* ===================== WELCOME COUPONS ===================== */

export interface WelcomeCouponConfig {
  active: boolean;
  welcomeMessage: string;
  welcomeImageUrl: string;
  title?: string;
  discountPercentage?: string;
  validFrom?: string;
  validUntil?: string;
  minPurchaseAmount?: string;
  terms?: string;
  totalWelcomeSent?: number;
  totalNewCustomers?: number;
  totalExisting?: number;
}

export interface WelcomeCouponMetrics {
  totalWelcomeSent: number;
  totalNewCustomers: number;
  totalExisting: number;
  dailyTrend: Array<{ date: string; count: number }>;
}

export class WelcomeCouponClient {
  async upsertConfig(data: {
    storeId: string;
    active?: boolean;
    welcomeMessage: string;
    welcomeImageUrl: string;
    title?: string;
    discountPercentage?: string;
    validFrom?: string;
    validUntil?: string;
    minPurchaseAmount?: string;
    terms?: string;
  }): Promise<{ success: boolean; config: WelcomeCouponConfig }> {
    const res = await api.post('/sweepstakes/welcome-coupon', data);
    return res.data;
  }

  async getConfig(storeId: string): Promise<{ success: boolean; config: WelcomeCouponConfig }> {
    const res = await api.get(`/sweepstakes/welcome-coupon/${storeId}`);
    return res.data;
  }

  async toggleActive(storeId: string): Promise<{ success: boolean; active: boolean; config: WelcomeCouponConfig }> {
    const res = await api.patch(`/sweepstakes/welcome-coupon/${storeId}/toggle`);
    return res.data;
  }

  async getMetrics(storeId: string, params?: { startDate: string; endDate: string }): Promise<{ success: boolean; metrics: WelcomeCouponMetrics }> {
    const res = await api.get(`/sweepstakes/welcome-coupon/${storeId}/metrics`, { params });
    return res.data;
  }
}

export const welcomeCouponClient = new WelcomeCouponClient();

/* ===================== REFERRAL REWARDS (por tienda) ===================== */

/** Recompensa al referidor: UN cupón ($X OFF) la primera vez que alguien se registra con su código. */
export interface ReferralRewardConfig {
  active: boolean;
  title: string;
  amount: number;
  minPurchase: number;
  imageUrl?: string;
  /** Banners de las páginas del referidor (optin, gracias, mis referidos): desktop grande, mobile vertical. */
  bannerDesktopUrl?: string;
  bannerMobileUrl?: string;
  message?: string;
  /** Texto que comparte el referidor (WhatsApp/SMS). {name} {store} {title} {minPurchase} {link} */
  shareMessage?: string;
  terms?: string;
  referredBonusCoupon: boolean;
  /** Programa "invita a N amigos" desde /me (23 oct 2026). */
  invitesRequired?: number;
  validDays?: number;
  allowRepeatPhones?: boolean;
}

export interface ReferralProgramReferrer {
  customerId: string;
  name: string;
  phone: string;
  invites: number;
  rounds: number;
  replied: number;
  shopsYes: number;
  shopsNo: number;
  zips: number;
  newCustomers: number;
  lastAt: string;
}
export interface ReferralProgramStats {
  ok: boolean;
  referrers: ReferralProgramReferrer[];
  totals: { invites: number; newCustomers: number; coupons: number; redeemed: number };
}

export interface ReferralRewardItem {
  _id: string;
  code: string;
  customer: string;
  referredPhone?: string;
  title?: string;
  amount?: number;
  minPurchase?: number;
  status: 'pending' | 'redeemed' | 'cancelled';
  mmsStatus?: 'sent' | 'failed' | 'skipped';
  createdAt: string;
  expiresAt?: string;
  redeemedAt?: string;
}

export class ReferralRewardClient {
  async getConfig(
    storeId: string
  ): Promise<{ success: boolean; config: ReferralRewardConfig | null; metrics: { awarded: number; redeemed: number } }> {
    const res = await api.get(`/sweepstakes/referral-reward/${storeId}`);
    return res.data;
  }

  async upsertConfig(data: ReferralRewardConfig & { storeId: string }): Promise<{ success: boolean; config: ReferralRewardConfig }> {
    const res = await api.post('/sweepstakes/referral-reward', data);
    return res.data;
  }

  async toggleActive(storeId: string): Promise<{ success: boolean; active: boolean; config: ReferralRewardConfig }> {
    const res = await api.patch(`/sweepstakes/referral-reward/${storeId}/toggle`);
    return res.data;
  }

  async programStats(storeId: string): Promise<ReferralProgramStats> {
    const res = await api.get(`/sweepstakes/referral-reward/${storeId}/program/stats`);
    return res.data;
  }

  async listRewards(storeId: string, status?: string): Promise<{ success: boolean; count: number; data: ReferralRewardItem[] }> {
    const res = await api.get(`/sweepstakes/referral-reward/${storeId}/rewards`, { params: status ? { status } : undefined });
    return res.data;
  }
}

export const referralRewardClient = new ReferralRewardClient();

export const prizesClient = new PrizesClient();

