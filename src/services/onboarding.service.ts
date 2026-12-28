import type { Billing, Deal } from '@/components/application-ui/content-shells/client-flow/model';
import { api } from '@/libs/axios';

const BASE = '/onboarding';
export type OnboardingConfig = {
  priceVersion: number;
  priceList: Record<string, number>;
  canManagePrices: boolean;
  billing: false;
  whatsappNotifications: false;
  email: boolean;
  docusign: boolean;
  maxFileBytes: number;
};
export type OnboardingSummary = {
  total: number;
  states: Record<string, { count: number; total: number }>;
  areas: Record<string, number>;
};
export type OnboardingNotice = {
  id: string;
  caseId: string;
  title: string;
  message: string;
  at: string;
  read: boolean;
};
export type ActivityRow = {
  caseId: string;
  name: string;
  number: string;
  event: {
    id: string;
    text: string;
    kind: string;
    at: string;
    actor: { id: string; email: string; role: string };
  };
};
export type Page<T> = { data: T[]; total: number; page: number; limit: number };
export type InvoiceRow = {
  id: string;
  caseId: string;
  code: string;
  storeName: string;
  quote: string;
  date: string;
  generatedAt: string;
  total: number;
  revision: number;
  fileName: string;
};
export type OnboardingFileKind = 'photo' | 'signed-contract';
export type OnboardingDocumentKind = 'quote' | 'contract' | 'technical-sheet';
export type OnboardingUser = { id: string; name: string; email: string; role: string };
export type OnboardingStore = {
  id: string;
  name: string;
  address: string;
  zip: string;
  customerCount: number;
};
const key = () => crypto.randomUUID();
async function result<T>(path: string) {
  return (await api.get<{ ok: true; data: T }>(`${BASE}${path}`)).data.data;
}
async function mutate(path: string, body: unknown) {
  return (
    await api.post<{ ok: true; data: Deal; fileId?: string; job?: { id: string; state: string } }>(
      `${BASE}${path}`,
      body
    )
  ).data;
}
export const onboardingService = {
  invoices: async (params: {
    page: number;
    limit: number;
    q?: string;
    from?: string;
    to?: string;
  }) => (await api.get<Page<InvoiceRow>>(`${BASE}/invoices`, { params })).data,
  generateInvoice: (id: string, version: number, billing: Billing, requestId: string) =>
    mutate(`/cases/${id}/invoices`, { version, billing, requestId }),
  publishPrices: async (version: number, priceList: Record<string, number>) =>
    (await api.put(`${BASE}/price-list`, { version, priceList })).data,
  config: () => result<OnboardingConfig>('/config'),
  summary: () => result<OnboardingSummary>('/summary'),
  list: async (params: {
    page: number;
    limit: number;
    q?: string;
    area?: string;
    status?: string;
    from?: string;
    to?: string;
  }) => (await api.get<Page<Deal>>(`${BASE}/cases`, { params })).data,
  detail: (id: string) => result<Deal>(`/cases/${id}`),
  create: () => mutate('/cases', { requestId: key() }),
  patch: async (id: string, version: number, patch: Partial<Deal>) =>
    (await api.patch<{ data: Deal }>(`${BASE}/cases/${id}`, { version, patch })).data.data,
  action: (id: string, version: number, action: string, reason = '') =>
    mutate(`/cases/${id}/actions`, { version, action, reason, requestId: key() }),
  upload: async (id: string, version: number, file: File, kind: OnboardingFileKind) =>
    (
      await api.post<{ data: Deal }>(`${BASE}/cases/${id}/files`, file, {
        params: { version, kind, name: file.name },
        headers: { 'Content-Type': file.type },
      })
    ).data.data,
  removePhoto: async (id: string, version: number, fileId: string) =>
    (await api.delete<{ data: Deal }>(`${BASE}/cases/${id}/files/${fileId}`, { data: { version } }))
      .data.data,
  file: async (id: string, fileId: string) =>
    (await api.get<Blob>(`${BASE}/cases/${id}/files/${fileId}/content`, { responseType: 'blob' }))
      .data,
  document: (id: string, version: number, kind: OnboardingDocumentKind) =>
    mutate(`/cases/${id}/documents`, { version, kind, requestId: key() }),
  email: (id: string, version: number, kind: 'proposal' | 'campaign') =>
    mutate(`/cases/${id}/email`, { version, kind, requestId: key() }),
  notices: () => result<OnboardingNotice[]>('/notifications'),
  markRead: (id: string) => api.post(`${BASE}/cases/${id}/read`, {}),
  activity: async (params: { page: number; limit: number; q: string }) =>
    (await api.get<Page<ActivityRow>>(`${BASE}/activity`, { params })).data,
  reports: () => result<Deal[]>('/reports/campaigns'),
  deliveries: (id: string) =>
    result<{ _id: string; kind: string; state: string; attempts: number; error?: string }[]>(
      `/cases/${id}/deliveries`
    ),
  users: () => result<OnboardingUser[]>('/users'),
  stores: async (q: string) =>
    (await api.get<{ data: OnboardingStore[] }>(`${BASE}/stores`, { params: { q } })).data.data,
  linkStore: (id: string, version: number, storeId: string) =>
    mutate(`/cases/${id}/store`, { version, storeId }),
  createStore: (id: string, version: number, ownerId: string) =>
    mutate(`/cases/${id}/store/create`, { version, ownerId }),
  syncAudience: (id: string, version: number) => mutate(`/cases/${id}/audience/sync`, { version }),
  syncCampaign: (id: string, version: number, campaignId: string) =>
    mutate(`/cases/${id}/campaigns/${campaignId}/sync`, { version }),
  sendSignature: (id: string, version: number) =>
    mutate(`/cases/${id}/signature/send`, { version, requestId: key() }),
  syncSignature: (id: string, version: number) =>
    mutate(`/cases/${id}/signature/sync`, { version }),
};
