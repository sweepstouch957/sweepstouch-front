// src/services/stores.service.ts
import { api } from '@/libs/axios';
import { Customer } from '@/models/customer';
import { PaginatedResponse } from '@/models/pagination';
import { AxiosResponse } from 'axios';
import type { BusinessType } from './campaing.service';

/* ===================== Types ===================== */
export type DebtStatus = 'all' | 'ok' | 'min_low' | 'low' | 'mid' | 'high' | 'critical';

export interface ContactInfoItem {
  type: 'manager' | 'owner' | 'secretary' | 'assistant' | 'other';
  name: string;
  phone: string;
}

export interface EquipmentItem {
  id: string;
  label: string;
  qty: number;
  price: number;
  type: 'tablet' | 'printer';
}

export interface MaterialItem {
  id: string;
  name: string;
  material: string;
  price: number;
  qty: number;
}

/**
 * Sender Infobip por defecto cuando la tienda no tiene uno propio.
 * Debe coincidir con INFOBIP_SENDER_ID del backend (sms-worker/providers/infobip.js).
 */
export const DEFAULT_INFOBIP_SENDER = '18554407056';
/** Short code de Infobip: la campaña marcada "sale por short code" lleva este sourceTn. */
export const SHORT_CODE = '912608';

export interface Store {
  id: string;
  _id: string;
  name: string;
  address: string;
  zipCode: string;
  /** Plan comercial. NO es el rubro: para eso está `businessType`. */
  type: 'elite' | 'basic' | 'free';
  /** Rubro del negocio: súper, restaurante, gimnasio, farmacia… */
  businessType?: BusinessType;
  location?: {
    type: 'Point';
    coordinates: [number, number];
  };
  ownerId: string;
  description?: string;
  slug?: string;
  /** Linktree de esta tienda abre el de otra (slug destino). Vacío = el propio. */
  linktreeStoreSlug?: string;
  mmsTheme?: any;
  /** Marca del catálogo a la que pertenece la tienda (id). */
  brand?: string | null;
  image: string;
  /** Foto de la tienda física (fachada). */
  storePhoto?: string;
  active: boolean;
  subscription?: string;
  phoneNumber?: string;
  customerCount: number;
  provider: 'infobip';
  createdAt: string;
  updatedAt: string;
  accessCode?: string;
  membershipType?: 'mensual' | 'semanal' | 'especial';
  paymentMethod?: 'central_billing' | 'card' | 'quickbooks' | 'ach' | 'wire' | 'cash';
  startContractDate?: string | null; // ISO o null
  aniversaryStore?: Date | null;
  circularss?: boolean;
  circularssUrl?: string | null;
  circularPriority?: 'circularss' | 'panel';
  /** Confirmación al registrarse en el sorteo/opt-in (default mms). */
  optinConfirmation?: 'mms' | 'sms' | 'none';
  /** Pausa de campañas para los registrados en sus sorteos desde `since` (medición). */
  campaignHold?: CampaignHold;
  cancelContractDate?: string | null;
  cancelContractReason?: string;
  status?: 'active' | 'inactive' | 'suspended' | 'cancelled';
  inactiveReason?: string;
  suspendedReason?: string;
  billingNextDate?: string | null;
  billingLastPeriodEnd?: string | null;
  creditStatus?: 'ok' | 'delinquent' | 'suspended';
  lng?: number | null;
  lat?: number | null;
  email?: string;
  infobipSenderId?: string;
  infobipShortcode?: string;
  /** Las campañas de la tienda salen por el short code 912608. */
  campaignShortCode?: boolean;

  // 🆕 Social Links
  socialLinks?: {
    facebook?: string;
    instagram?: string;
    website?: string;
  };

  // 🆕 Tablet / Kiosko
  kioskTabletStatus?: 'instalada' | 'desinstalada' | 'sin_instalar';
  kioskTabletDate?: string | null; // YYYY-MM-DD o ISO
  kioskTabletQuantity?: number | null;
  /** Alias con el que se emparejan las tablets cuando su nombre no usa el slug. */
  kioskTag?: string | null;

  // 🆕 Equipment & Materials (Step 2)
  equipment?: EquipmentItem[];
  materials?: MaterialItem[];
  equipmentTotal?: number;
  sectionBTotal?: number;
  grandTotal?: number;

  // 🆕 Contact Info
  contactInfo?: ContactInfoItem[];

  // 🆕 Pause History
  pauseHistory?: {
    startDate?: string | null;
    endDate?: string | null;
    reason?: string;
  }[];

  // 🆕 Uploaded Contracts
  contracts?: {
    fileName?: string;
    fileUrl?: string;
    uploadedAt?: string;
    signedAt?: string | null;
  }[];
}

export interface UpdateStoreBody {
  /** Número que el bot de WhatsApp muestra al final de sus mensajes (si está prendido). */
  listsPhone?: string;
  listsPhoneEnabled?: boolean;
  /** Listas de compra de la tienda; apagadas se ocultan en linktree, Mi cuenta y RCS. */
  listsEnabled?: boolean;
  listsLinkUrl?: string;
  linktreeStoreSlug?: string;
  name?: string;
  /** Imagen de ESTA tienda. El logo de la marca vive en mmsTheme.logoUrl. */
  image?: string;
  /** Foto de la tienda física (fachada). Cloudinary carpeta store-photos. */
  storePhoto?: string;
  address?: string;
  zipCode?: string;
  type?: 'elite' | 'basic' | 'free';
  active?: boolean;
  phoneNumber?: string;
  provider?: 'infobip';
  infobipSenderId?: string;
  infobipShortcode?: string;
  /** Las campañas de la tienda salen por el short code 912608. */
  campaignShortCode?: boolean;
  location?: { type: 'Point'; coordinates: [number, number] };
  membershipType?: 'mensual' | 'semanal' | 'especial';
  paymentMethod?: 'central_billing' | 'card' | 'quickbooks' | 'ach' | 'wire' | 'cash';
  startContractDate?: string | null; // ISO o null
  aniversaryStore?: Date | null;
  circularss?: boolean;
  circularssUrl?: string | null;
  circularPriority?: 'circularss' | 'panel';
  /** Confirmación al registrarse en el sorteo/opt-in (default mms). */
  optinConfirmation?: 'mms' | 'sms' | 'none';
  /** Pausa de campañas para los registrados en sus sorteos desde `since` (medición). */
  campaignHold?: CampaignHold;
  cancelContractDate?: string | null;
  cancelContractReason?: string;
  status?: 'active' | 'inactive' | 'suspended' | 'cancelled';
  inactiveReason?: string;
  suspendedReason?: string;
  billingNextDate?: string | null;
  billingLastPeriodEnd?: string | null;
  creditStatus?: 'ok' | 'delinquent' | 'suspended';

  // 🆕 Social Links
  socialLinks?: {
    facebook?: string;
    instagram?: string;
    website?: string;
  };

  // 🆕 Slug (editable by admin)
  slug?: string;

  // 🆕 Tablet / Kiosko
  kioskTabletStatus?: 'instalada' | 'desinstalada' | 'sin_instalar';
  kioskTabletDate?: string | null;
  kioskTabletQuantity?: number | null;

  // 🆕 Equipment & Materials (Step 2)
  equipment?: EquipmentItem[];
  materials?: MaterialItem[];
  equipmentTotal?: number;
  sectionBTotal?: number;
  grandTotal?: number;

  // 🆕 Contact Info
  contactInfo?: ContactInfoItem[];

  // 🆕 Pause History
  pauseHistory?: {
    startDate?: string | null;
    endDate?: string | null;
    reason?: string;
  }[];

  // 🆕 Uploaded Contracts
  contracts?: {
    fileName?: string;
    fileUrl?: string;
    uploadedAt?: string;
    signedAt?: string | null;
  }[];

  // 🆕 MMS Branding
  mmsTheme?: {
    primaryColor?: string;
    primaryDark?: string;
    accentColor?: string;
    textOnPrimary?: string;
    footerBg?: string;
    logoUrl?: string;
    ctaText?: string;
    footerText?: string;
    headerStyle?: 'classic' | 'modern' | 'minimal' | 'bold';
  };

  // 🆕 Brand reference (`null` desasocia la marca)
  brand?: string | null;
}

export interface GetStoresResponse {
  success: boolean;
  count: number;
  total: number;
  /** Con búsqueda: coincidencias que quedaron fuera por el filtro de estado. */
  otherStatusMatches?: number;
  pagination?: {
    next?: { page: number; limit: number };
    prev?: { page: number; limit: number };
  };
  data: Store[];
}

// 🆕 resumen de billing por categoría
export interface BillingBucketSummary {
  count: number;
  totalPending: number;
}

/**
 * ✅ Antes: ok/low/high
 * ✅ Ahora: ok/min_low/low/mid/high/critical
 *
 * Si tu endpoint /store/billing-summary todavía devuelve solo ok/low/high,
 * podés dejar esto como estaba.
 * Pero si ya lo vas a ampliar, este tipo te queda perfecto.
 */
export interface BillingSummaryResponse {
  ok: BillingBucketSummary;
  min_low?: BillingBucketSummary;
  low: BillingBucketSummary;
  mid?: BillingBucketSummary;
  high: BillingBucketSummary;
  critical?: BillingBucketSummary;
  overall: {
    totalStores: number;
    totalPending: number;
  };
}

export const emptyStore: Store = {
  id: '',
  _id: '',
  name: '',
  address: '',
  zipCode: '',
  type: 'free',
  location: { type: 'Point', coordinates: [0, 0] },
  ownerId: '',
  description: '',
  slug: '',
  image: '',
  active: false,
  phoneNumber: '',
  provider: 'infobip',
  createdAt: '',
  updatedAt: '',
  customerCount: 0,
};

export interface GetStoresParams {
  page?: number;
  limit?: number;
  search?: string;
  type?: 'elite' | 'basic' | 'free' | '';
  sortBy?: string;
  order?: 'asc' | 'desc';
  status?: 'all' | 'active' | 'suspended' | 'cancelled';

  // ✅ filtros de morosidad (AMPLIADO)
  debtStatus?: DebtStatus;

  minDebt?: string;
  maxDebt?: string;

  audienceLt?: string;

  // ⭐ filtro por proveedor SMS
  provider?: 'all' | 'infobip';

  // ⭐ pertenece a Circularss
  circularss?: 'all' | 'true' | 'false';

  paymentMethod?: 'all' | 'central_billing' | 'card' | 'quickbooks' | 'ach' | 'wire' | 'cash';
}

/* ===================== API ===================== */
export const getStoresWithoutFilters = async (): Promise<Store[]> => {
  const res = await api.get<Store[]>('/store');
  return res.data;
};

export const getStores = async ({
  page = 1,
  limit = 25,
  search = '',
  type = '',
  status = 'all',
  sortBy = 'customerCount',
  order = 'desc',
  audienceLt = '',

  // ✅ default sigue igual
  debtStatus = 'all',
  minDebt = '',
  maxDebt = '',
  paymentMethod = 'all',
  provider = 'all',
  circularss = 'all',
}: GetStoresParams): Promise<GetStoresResponse> => {
  const params: Record<string, any> = {
    page,
    limit,
    search,
    sortBy,
    debtStatus,
    minDebt,
    maxDebt,
    order,
    paymentMethod,
    provider,
  };

  if (type) params.type = type;
  if (status !== 'all') params.status = status;
  if (circularss !== 'all') params.circularss = circularss;

  if (!!audienceLt) {
    params.lt = audienceLt;
  }

  const res = await api.get<GetStoresResponse>('/store/filter', { params });
  return res.data;
};

// 🆕 Obtener resumen global de morosidad
export const getStoresBillingSummary = async (opts?: {
  status?: 'all' | 'active' | 'suspended' | 'cancelled';
}): Promise<BillingSummaryResponse> => {
  const params: Record<string, any> = {};
  if (opts?.status && opts.status !== 'all') {
    params.status = opts.status;
  }

  const res = await api.get<BillingSummaryResponse>('/store/billing-summary', { params });
  return res.data;
};

export const getAllStores = async (): Promise<Store[]> => {
  const res: AxiosResponse<Store[]> = await api.get('/store');
  return res.data;
};

export const getStoreById = async (id: string): Promise<Store> => {
  const res = await api.get(`/store/${id}`);
  return res.data;
};

/** Búsqueda de tiendas por relevancia (AI) — usada por el command palette. */
export const aiSearchStores = async (q: string, signal?: AbortSignal): Promise<any[]> => {
  const res = await api.get('/store/ai/search', {
    params: { q, limit: 12, score: '1' },
    signal,
  });
  return res.data?.data ?? [];
};

/** Descarga una imagen remota como Blob (para convertirla a dataURL en el cliente). */
export const fetchImageBlob = async (src: string): Promise<Blob | null> => {
  const response = await fetch(src);
  if (!response.ok) return null;
  return response.blob();
};

export const getStoreCustomers = async (
  storeId: string,
  page: number = 1,
  limit: number = 10
): Promise<PaginatedResponse<Customer>> => {
  const res = await api.get(`/store/${storeId}/customers?page=${page}&limit=${limit}`);
  return res.data;
};

export const createStore = async (store: Store): Promise<Store> => {
  const res = await api.post<Store>('/store', store);
  return res.data;
};

export const updateStore = async (id: string, store: Store): Promise<Store> => {
  const res = await api.patch<Store>(`/store/${id}`, store);
  return res.data;
};

export interface CampaignHold {
  active: boolean;
  since: string | null;
  /** Sorteos ya habilitados: sus registrados vuelven a recibir campañas. */
  releasedSweepstakes: string[];
}

export interface CampaignHoldStatus {
  hold: CampaignHold;
  sweepstakes: Array<{ id: string; name: string; status: string | null; count: number; lastAt: string; released: boolean }>;
  /** Números retenidos ahora mismo. */
  held: number;
}

/** Cuántos números retiene la pausa, por sorteo. */
export async function getCampaignHold(storeId: string): Promise<CampaignHoldStatus> {
  const { data } = await api.get(`/sweepstakes/participants/campaign-hold/${storeId}`);
  return data;
}

export async function updateStorePatch(id: string, body: UpdateStoreBody) {
  const hasAnniversary = Object.prototype.hasOwnProperty.call(body, 'aniversaryStore');
  const anniversary =
    body.aniversaryStore == null ? null : new Date(body.aniversaryStore).toISOString();
  const payload = hasAnniversary ? { ...body, aniversaryStore: anniversary } : body;
  const res = await api.patch(`/store/${id}`, payload);
  if (hasAnniversary) {
    const savedAnniversary = res.data?.aniversaryStore;
    const savedTime = savedAnniversary == null ? null : new Date(savedAnniversary).getTime();
    const expectedTime = anniversary == null ? null : new Date(anniversary).getTime();
    if (savedTime !== expectedTime) {
      throw new Error(
        'El backend no guardó aniversaryStore. Revisa que el store-service en ejecución use el modelo actualizado.'
      );
    }
  }
  return res.data;
}

/**
 * Guarda la marca de la tienda tocando SÓLO lo que cambió: cada clave de `theme`
 * viaja como `mmsTheme.<clave>` (un `$set` por campo). Mandar el objeto entero
 * pisaba lo que otra persona u otra app (vendor) hubiera guardado en las demás.
 * `brand: null` desasocia la marca; sin la clave, no se toca.
 */
export async function updateStoreBranding(
  id: string,
  changes: { theme?: NonNullable<UpdateStoreBody['mmsTheme']>; brand?: string | null }
): Promise<Store> {
  const body: Record<string, unknown> = {};
  Object.entries(changes.theme ?? {}).forEach(([key, value]) => {
    body[`mmsTheme.${key}`] = value;
  });
  if (changes.brand !== undefined) body.brand = changes.brand;
  const res = await api.patch(`/store/${id}`, body);
  return res.data;
}

export const deleteStore = async (id: string): Promise<void> => {
  await api.delete(`/store/${id}`);
};

export const getStoreByOwnerId = async (ownerId: string): Promise<Store[]> => {
  const res = await api.get<Store[]>(`/store/owner/${ownerId}`);
  return res.data;
};

export const getStoreByName = async (name: string): Promise<Store[]> => {
  const res = await api.get<Store[]>(`/store/name/${name}`);
  return res.data;
};

export const getStoreByAddress = async (address: string): Promise<Store[]> => {
  const res = await api.get<Store[]>(`/store/address/${address}`);
  return res.data;
};

export const getStoreByZipCode = async (zipCode: string): Promise<Store[]> => {
  const res = await api.get<Store[]>(`/store/zipCode/${zipCode}`);
  return res.data;
};

export const getStoreByActive = async (active: boolean): Promise<Store[]> => {
  const res = await api.get<Store[]>(`/store/active/${active}`);
  return res.data;
};

export const getStoreByCreatedAt = async (createdAt: string): Promise<Store[]> => {
  const res = await api.get<Store[]>(`/store/createdAt/${createdAt}`);
  return res.data;
};

export const getStoreByUpdatedAt = async (updatedAt: string): Promise<Store[]> => {
  const res = await api.get<Store[]>(`/store/updatedAt/${updatedAt}`);
  return res.data;
};

export const getStoreByImage = async (image: string): Promise<Store[]> => {
  const res = await api.get<Store[]>(`/store/image/${image}`);
  return res.data;
};

export const getStoreByDescription = async (description: string): Promise<Store[]> => {
  const res = await api.get<Store[]>(`/store/description/${description}`);
  return res.data;
};

export const getStoreByIdAndOwnerId = async (id: string, ownerId: string): Promise<Store[]> => {
  const res = await api.get<Store[]>(`/store/${id}/owner/${ownerId}`);
  return res.data;
};

export const getStoreBySlug = async (slug: string): Promise<Store> => {
  const res = await api.get<Store>(`/store/slug/${slug}`);
  return res.data;
};

export const updateStoreBySlug = async (
  slug: string,
  body: Partial<UpdateStoreBody & { mmsTheme?: any }>
): Promise<Store> => {
  const res = await api.patch<Store>(`/store/by-slug/${slug}`, body);
  return res.data;
};

// 🆕 Obtener StoreRequests (Leads)
export const getStoreRequests = async (params?: { status?: string }): Promise<any[]> => {
  const res = await api.get('/store/request', { params });
  return res.data;
};

export const updateStoreRequest = async (id: string, body: Record<string, any>): Promise<any> => {
  const res = await api.patch(`/store/request/${id}`, body);
  return res.data?.data || res.data;
};

/* ===================== Store Contracts ===================== */
export type ContractStatus = 'pending' | 'contract_created' | 'signed' | 'cancelled';

export interface StoreContract {
  _id: string;
  storeName: string;
  address: string;
  phone: string;
  email: string;
  cashRegisters: number;
  tabletType: 'large' | 'small' | 'none';
  tabletCount: number;
  tabletCostEach: number;
  hasPrinters: boolean;
  printerCount: number;
  installationCost: number;
  notes?: string;
  status: ContractStatus;
  storeId?: string;
  createdBy?: { name: string; email: string };
  source?: 'admin_panel' | 'landing' | 'other';
  createdAt: string;
  updatedAt: string;
}

export interface CreateContractBody {
  storeName: string;
  address: string;
  phone: string;
  email: string;
  cashRegisters: number;
  tabletType: 'large' | 'small' | 'none';
  tabletCount: number;
  tabletCostEach: number;
  hasPrinters: boolean;
  printerCount: number;
  installationCost: number;
  notes?: string;
  storeId?: string;
  createdBy?: { name: string; email: string };
  source?: 'admin_panel' | 'landing' | 'other';
}

export interface ContractListResponse {
  data: StoreContract[];
  total: number;
  page: number;
  totalPages: number;
}

export interface ContractStatsResponse {
  total: number;
  pending: number;
  created: number;
  signed: number;
  cancelled: number;
}

export const getContracts = async (params?: {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
}): Promise<ContractListResponse> => {
  const res = await api.get('/store/contracts', { params });
  return res.data;
};

export const getContractStats = async (): Promise<ContractStatsResponse> => {
  const res = await api.get('/store/contracts/stats');
  return res.data;
};

export const getContractById = async (id: string): Promise<StoreContract> => {
  const res = await api.get(`/store/contracts/${id}`);
  return res.data;
};

export const createContractApi = async (body: CreateContractBody): Promise<StoreContract> => {
  const res = await api.post('/store/contracts', body);
  return res.data;
};

export const patchContract = async (
  id: string,
  body: Partial<StoreContract>
): Promise<StoreContract> => {
  const res = await api.patch(`/store/contracts/${id}`, body);
  return res.data;
};

export const deleteContractApi = async (id: string): Promise<void> => {
  await api.delete(`/store/contracts/${id}`);
};

// ── Duplicate Store (admin-only) ──────────────────────────────────────────────
export interface DuplicateStorePayload {
  name?: string; // optional new name (default: "Original (Copy)")
}

export interface DuplicateStoreResponse {
  ok: boolean;
  store: Store;
  customersCopied: number;
  message: string;
}

export const duplicateStore = async (
  storeId: string,
  payload?: DuplicateStorePayload
): Promise<DuplicateStoreResponse> => {
  const res = await api.post(`/store/${storeId}/duplicate`, payload || {});
  return res.data;
};

const storesService = {
  getStores,
  getStoresBillingSummary,
  getStoreById,
  createStore,
  updateStore,
  deleteStore,
  getStoreByOwnerId,
  getStoreByName,
  getStoreCustomers,
  getStoreByAddress,
  getStoreByZipCode,
  getStoreByActive,
  getStoreByCreatedAt,
  getStoreBySlug,
  getStoreByUpdatedAt,
  getStoreByImage,
  getStoreByDescription,
  getStoreByIdAndOwnerId,
  getStoreRequests,
  updateStoreRequest,
  getContracts,
  getContractStats,
  getContractById: getContractById,
  createContract: createContractApi,
  patchContract,
  deleteContract: deleteContractApi,
  duplicateStore,
};

export default storesService;
