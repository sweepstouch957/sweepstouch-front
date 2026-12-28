import { api } from '@/libs/axios';
import type { PaginatedResponse } from '@/models/pagination';

export interface Customer {
  _id?: string;
  firstName: string;
  phoneNumber: string;
  countryCode: string;
  stores: string[];
  active?: boolean;
  createdAt?: string;
}

/** Resultado de una importación (suma de todos los lotes enviados). */
export interface ImportCustomersResult {
  total: number;
  inserted: number;
  updated: number;
  failed: number;
  errors: { row: number; reason: string; data?: unknown }[];
  /**
   * Si un lote falló a medio camino: cuántas filas del archivo NO se llegaron a enviar y por qué.
   * Lo anterior ya quedó guardado, así que se reporta en vez de perderlo.
   */
  interrupted?: { sent: number; pending: number; reason: string };
}

/** Respuesta de /tracking/phones/reactivar (vista previa o ejecución). */
export interface ReactivarPhonesResult {
  dryRun: boolean;
  totalInactives: number;
  recoverableCount?: number;
  recoveredCount?: number;
  /** Inactivos que respondieron STOP: nunca se reactivan. */
  skippedOptOut?: number;
  /** Apagados a mano desde el directorio: se reactivan a mano, no en lote. */
  skippedManual?: number;
  sampleRecovered?: string[];
  preview?: { phone: string; reason: string; comment: string }[];
}

/** Respuesta de /tracking/phones/normalize-format. */
export interface NormalizePhonesResult {
  dryRun: boolean;
  totalCustomers: number;
  toNormalizeCount?: number;
  wouldMergeCount?: number;
  normalizedCount?: number;
  mergedCount?: number;
  preview?: { original: string; normalized: string; action: string }[];
}

export type BulkPhonesMode = 'inactivate_uploaded' | 'activate_uploaded' | 'keep_uploaded_active';

/** Respuesta de /tracking/phones/bulk-inactivate. */
export interface BulkPhonesResult {
  dryRun: boolean;
  mode: BulkPhonesMode;
  inputCount: number;
  matchedCount?: number;
  toActivateCount?: number;
  toDeactivateCount?: number;
  activatedCount?: number;
  deactivatedCount?: number;
  /** Números del archivo que respondieron STOP: no se activan. */
  skippedOptOut?: number;
  preview?: { phone: string; action: string }[];
  previewActivate?: string[];
  previewDeactivate?: string[];
}

/**
 * Clasificación de un número según su historial de entregas:
 * - `optout`    el usuario mandó STOP o el carrier lo bloqueó
 * - `invalid`   el número no existe o no puede recibir SMS
 * - `recurrent` sólo errores blandos, pero repetidos y sin una sola entrega
 * - `watch`     falló poco o llegó a recibir: NO se toca
 */
export type PhoneAnalysisClass = 'optout' | 'invalid' | 'recurrent' | 'watch';

export interface PhoneAnalysisRow {
  phone: string;
  provider: string;
  class: PhoneAnalysisClass;
  purgeable: boolean;
  attempts: number;
  failures: number;
  deliveries: number;
  spanDays: number;
  firstFailAt: string | null;
  lastFailAt: string | null;
  lastDeliveredAt: string | null;
  codes: { code: string; reason: string; class: string; permanent: boolean }[];
  mainReason: string;
}

export interface PhoneAnalysisResponse {
  dryRun: boolean;
  windowDays: number;
  minFailures: number;
  classes?: PhoneAnalysisClass[];
  totals: Record<PhoneAnalysisClass | 'purgeable', number>;
  rows?: PhoneAnalysisRow[];
  totalRows?: number;
  page?: number;
  pageSize?: number;
  matched?: number;
  /** Cuántos se quitaron de la audiencia de esta tienda. */
  updated?: number;
  /** De esos, cuántos quedaron sin ninguna tienda y se apagaron del todo. */
  deactivated?: number;
  scope?: 'store';
  storeId?: string;
  samplePhones?: string[];
  note?: string;
}

class CustomerClient {
  async getCustomers(page = 1, limit = 100): Promise<PaginatedResponse<Customer>> {
    const res = await api.get('/customers', {
      params: { page, limit },
    });
    return res.data;
  }

  async createCustomer(data: Customer): Promise<Customer> {
    const res = await api.post('/customers', data);
    return res.data;
  }

  async getCustomersByStore(
    storeId: string,
    page = 1,
    limit = 100,
    search?: string
  ): Promise<PaginatedResponse<Customer>> {
    const res = await api.get(`/customers/store/${storeId}`, {
      params: { page, limit, ...(search ? { search } : {}) },
    });
    return res.data;
  }

  /** Completa datos del cliente (PATCH /customers/:id). fullName se parte en nombre y apellido en el backend. */
  async updateCustomerInfo(id: string, data: { fullName?: string; email?: string }): Promise<any> {
    const res = await api.patch(`/customers/${id}`, data);
    return res.data;
  }

  /**
   * Activa/inactiva un cliente por teléfono (PATCH /customers/by-phone).
   * OJO: `active` es global — aplica al número en TODAS sus tiendas. La nota se agrega a la
   * bitácora del cliente (no la pisa) y `respectOptOut` hace que el backend se niegue (409)
   * a reactivar a quien se dio de baja respondiendo STOP.
   */
  async setCustomerActiveByPhone(phoneNumber: string, active: boolean): Promise<{ matched: number }> {
    const res = await api.patch('/customers/by-phone', {
      phoneNumber,
      active,
      respectOptOut: true,
      comments: `[PANEL] ${active ? 'Activado' : 'Inactivado'} manualmente desde el directorio (${new Date().toISOString()})`,
    });
    return res.data;
  }

  /** Inactiva en bloque los activos de la tienda: creados antes de `before` (YYYY-MM-DD) y/o
   *  sólo base importada (keepSweepstouch conserva cajeras, promotoras, referidos…). dryRun sólo cuenta. */
  async deactivateCustomersBulk(
    storeId: string,
    opts: { before?: string; keepSweepstouch?: boolean; dryRun: boolean }
  ): Promise<{
    matched?: number;
    remaining?: number;
    deactivated?: number;
    sweepstouch?: { total: number; byMethod: Record<string, number> } | null;
  }> {
    const res = await api.post(`/customers/store/${storeId}/deactivate-bulk`, opts);
    return res.data;
  }

  /** Búsqueda paginada de clientes dentro de una tienda (por nombre o teléfono).
   *  Devuelve solo el arreglo `data` de la respuesta paginada. */
  async searchCustomersByStore(
    storeId: string,
    params: { search?: string; page?: number; limit?: number } = {}
  ): Promise<any[]> {
    const res = await api.get(`/customers/store/${storeId}`, { params });
    return res.data?.data || [];
  }

  async exportCustomers(storeId: string): Promise<Pick<Customer, 'firstName' | 'phoneNumber'>[]> {
    const res = await api.get(`/customers/export/${storeId}`);
    return res.data.data;
  }

  /** Reporte: cuántos clientes con nombre real tiene cada tienda. */
  async getNamedByStore(): Promise<NamedByStoreResponse> {
    const res = await api.get('/customers/named-by-store');
    return res.data;
  }

  /**
   * Detalle exportable de una tienda: sólo clientes con nombre y teléfono.
   * `activeOnly` deja fuera los dados de baja (active !== true).
   */
  async getNamedStoreCustomers(storeId: string, activeOnly = false): Promise<NamedCustomer[]> {
    const res = await api.get(`/customers/named-by-store/${storeId}/customers`, {
      params: activeOnly ? { activeOnly: 'true' } : undefined,
    });
    return res.data?.data || [];
  }

  async upsertCustomer(data: {
    phoneNumber: string;
    firstName?: string;
    countryCode: string;
    stores: string[];
    active?: boolean;
  }): Promise<Customer> {
    const res = await api.post('/customers/upsert', data);
    return res.data;
  }

  async importCustomers(
    storeId: string, 
    customers: any[],
    onProgress?: (current: number, total: number) => void
  ): Promise<ImportCustomersResult> {
    const CHUNK_SIZE = 500;
    const finalResult: ImportCustomersResult = {
      total: 0,
      inserted: 0,
      updated: 0,
      failed: 0,
      errors: [],
    };

    const numChunks = Math.ceil(customers.length / CHUNK_SIZE);

    for (let i = 0; i < numChunks; i++) {
      const chunk = customers.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
      let data: any;
      try {
        const res = await api.post(`/customers/import/${storeId}`, { customers: chunk });
        data = res.data;
      } catch (err: any) {
        // Los lotes anteriores ya están guardados: se devuelve lo hecho y lo que faltó,
        // en vez de tirar todo y dejar al usuario sin saber qué entró.
        const sent = i * CHUNK_SIZE;
        if (sent === 0) throw err;
        finalResult.interrupted = {
          sent,
          pending: customers.length - sent,
          reason: err?.response?.data?.error || err?.message || 'Error de conexión',
        };
        return finalResult;
      }

      finalResult.total += data.total || 0;
      finalResult.inserted += data.inserted || 0;
      finalResult.updated += data.updated || 0;
      finalResult.failed += data.failed || 0;

      // Adjust the row index so the error matches the original Excel spreadsheet row
      if (data.errors && data.errors.length > 0) {
        const offsetErrors = data.errors.map((err: any) => ({
          ...err,
          row: err.row + (i * CHUNK_SIZE)
        }));
        finalResult.errors.push(...offsetErrors);
      }

      // Fire progress callback
      if (onProgress) {
        const currentProcessed = Math.min((i + 1) * CHUNK_SIZE, customers.length);
        onProgress(currentProcessed, customers.length);
      }
    }

    return finalResult;
  }

  // Obtener conteo total de clientes
  async getCustomerCount(): Promise<number> {
    const res = await api.get('/customers/count');
    return res.data.total;
  }

  async getCustomerCountByStore(id: string): Promise<number> {
    const res = await api.get('/customers/count/' + id);
    return res.data.total;
  }

  /** Búsqueda global de clientes por nombre, teléfono o email. */
  async searchCustomers(q: string, limit = 10): Promise<CustomerSearchResult[]> {
    const res = await api.get('/customers/search', { params: { q, limit } });
    return res.data?.data ?? [];
  }

  /** Agrega un número a una tienda, a varias, o a todas. Idempotente. */
  async addNumberToStores(data: {
    phoneNumber: string;
    firstName?: string;
    lastName?: string;
    email?: string;
    storeIds?: string[];
    allStores?: boolean;
  }): Promise<AddToStoresResult> {
    const res = await api.post('/customers/add-to-stores', data);
    return res.data;
  }

  /* ── Gestión de estado de teléfonos (backend routes /tracking/phones/*) ── */

  /** Inactiva/activa teléfonos en lote a partir de una lista cargada. */
  async bulkInactivatePhones(body: {
    storeId: string;
    phones: string[];
    mode: BulkPhonesMode;
    dryRun: boolean;
  }): Promise<BulkPhonesResult> {
    const res = await api.post('/tracking/phones/bulk-inactivate', body);
    return res.data;
  }

  /** Depura teléfonos con errores de entrega en un rango de fechas. */
  async depurarPhones(body: {
    storeId: string;
    from: string;
    to: string;
    provider: string;
    dryRun: boolean;
  }): Promise<any> {
    const res = await api.post('/tracking/phones/depurar', body);
    return res.data;
  }

  /**
   * Clasifica los números de una tienda dentro de una ventana (90 días por
   * defecto) antes de inactivar nada: opt-out, inválidos y reincidentes
   * (fallan una y otra vez sin que entre un solo mensaje).
   */
  async analizarPhones(body: {
    storeId: string;
    windowDays?: number;
    minFailures?: number;
    classes?: PhoneAnalysisClass[];
    page?: number;
    pageSize?: number;
    dryRun: boolean;
  }): Promise<PhoneAnalysisResponse> {
    const res = await api.post('/tracking/phones/analizar', body);
    return res.data;
  }

  /** Normaliza el formato de los teléfonos de una tienda (EE.UU. a 10 dígitos). */
  async normalizePhoneFormat(body: {
    storeId: string;
    dryRun: boolean;
  }): Promise<NormalizePhonesResult> {
    const res = await api.post('/tracking/phones/normalize-format', body);
    return res.data;
  }

  /** Reactiva teléfonos inactivos recuperables de una tienda. Nunca a quien respondió STOP. */
  async reactivarPhones(body: {
    storeId: string;
    dryRun: boolean;
  }): Promise<ReactivarPhonesResult> {
    const res = await api.post('/tracking/phones/reactivar', body);
    return res.data;
  }

  /**
   * Depuración SIN campaña: Infobip Number Lookup (HLR) sobre los números activos de la
   * tienda. dryRun = conteo y costo estimado; sin dryRun arranca un job en background
   * (202) que se sigue con `phoneAuditStatus`. Los muertos se inactivan.
   */
  async auditPhones(body: {
    storeId: string;
    dryRun: boolean;
    scope?: PhoneAuditScope;
    limit?: number;
  }): Promise<PhoneAuditEstimate | { dryRun: false; job: PhoneAuditJob }> {
    const res = await api.post('/tracking/phones/audit', body);
    return res.data;
  }

  async phoneAuditStatus(storeId: string): Promise<PhoneAuditStatus> {
    const res = await api.get(`/tracking/phones/audit/${storeId}`);
    return res.data;
  }

  async cancelPhoneAudit(storeId: string): Promise<{ ok: boolean }> {
    const res = await api.post(`/tracking/phones/audit/${storeId}/cancel`);
    return res.data;
  }

}

export type PhoneAuditScope = 'unverified' | 'all';

export interface PhoneAuditJob {
  storeId: string;
  scope: PhoneAuditScope;
  status: 'running' | 'done' | 'failed' | 'cancelled';
  total: number;
  done: number;
  valid: number;
  invalid: number;
  unknown: number;
  structureInvalid: number;
  networks: Record<string, number>;
  reasons: Record<string, number>;
  estCostUsd: number;
  startedAt: string;
  updatedAt: string;
  finishedAt: string | null;
  error: string;
}

export interface PhoneAuditEstimate {
  dryRun: true;
  scope: PhoneAuditScope;
  total: number;
  structureInvalid: number;
  toLookup: number;
  estCostUsd: number;
  costPerLookupUsd: number;
  validated: number;
  invalidated: number;
  /** Hasta 10 ejemplos de cada lado, para mirar a ojo. */
  sampleInvalid: string[];
  sampleLookup: string[];
  running: PhoneAuditJob | null;
}

export interface PhoneAuditStatus {
  job: PhoneAuditJob | null;
  validated: number;
  invalidated: number;
  unverified: number;
}

export interface CustomerSearchResult {
  _id: string;
  firstName?: string;
  lastName?: string;
  phoneNumber: string;
  email?: string;
  active?: boolean;
  /** Tiendas a las que ya pertenece — sirve para avisar si ya está asignado. */
  stores?: string[];
}

export interface AddToStoresResult {
  success: boolean;
  created: boolean;      // true si el cliente no existía
  phoneNumber: string;   // ya normalizado a +1XXXXXXXXXX
  targetStores: number;
  addedTo: number;       // tiendas nuevas donde quedó agregado
  alreadyIn: number;     // ya estaba en estas
  totalStores: number;   // total tras la operación
}

/**
 * Una fila del reporte de clientes con nombre.
 *
 * `total` cuenta pertenencias, no personas: un número que está en tres tiendas
 * suma en las tres. Es lo correcto acá — el reporte se lee tienda por tienda.
 */
export interface NamedByStoreRow {
  storeId: string;
  name: string;
  slug: string;
  /** Resuelto en el backend a partir de `active` + `status` del Store. */
  isActive: boolean;
  /** 'active' | 'inactive' | 'suspended' | 'cancelled' | 'deleted' */
  status: string;
  total: number;
  withPhone: number;
  /** Con un nombre de persona (no "Cliente", "Demo", ni vacío). */
  named: number;
  /** Con nombre Y teléfono: los que se pueden exportar y usar. */
  namedWithPhone: number;
  /** Clientes con active === true (misma regla que el export para campañas). */
  active: number;
  /** Nombre + teléfono + activo: los que reciben un envío personalizado. */
  namedWithPhoneActive: number;
  namedPct: number;
}

export interface NamedByStoreResponse {
  ok: boolean;
  generatedAt: string;
  data: NamedByStoreRow[];
  totals: {
    stores: number;
    total: number;
    withPhone: number;
    named: number;
    namedWithPhone: number;
    active: number;
    namedWithPhoneActive: number;
  };
}

export interface NamedCustomer {
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  email?: string;
  active?: boolean;
  createdAt?: string;
}

export const customerClient = new CustomerClient();
