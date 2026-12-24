import { billingQK } from '@/services/billing.service';
import {
  qboQK,
  qboService,
  type QboBalancesResponse,
  type QboCreateDraftsResult,
  type QboCuadreResponse,
  type QboCustomerLedger,
  type QboCustomersResponse,
  type QboDraftsResponse,
  type QboInvoiceDetail,
  type QboLinkResult,
  type QboMonthlyResponse,
  type QboReconcileResponse,
  type QboRetryResult,
  type QboServicesResponse,
  type QboStatus,
  type QboStoreDetail,
  type QboSyncPreview,
  type QboSyncResult,
} from '@/services/qbo.service';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';

/** Estado de la conexión. Sin esto, una tabla vacía se lee como "nadie debe nada". */
export function useQboStatus() {
  return useQuery<QboStatus>({
    queryKey: qboQK.status(),
    queryFn: qboService.status,
    staleTime: 1000 * 60 * 5,
    retry: false,
  });
}

/**
 * Cartera completa. Son 3 queries a QuickBooks (~5 s en frío) que el backend cachea 3 min.
 * staleTime alto y sin refetch al enfocar la ventana: cada refetch cuesta de verdad.
 */
export function useQboBalances(
  range?: { from?: string | null; to?: string | null; basis?: 'issue' | 'service' },
  opts?: { enabled?: boolean }
) {
  const from = range?.from ?? null;
  const to = range?.to ?? null;
  const basis = range?.basis ?? 'issue';
  return useQuery<QboBalancesResponse>({
    queryKey: qboQK.balances(from, to, basis),
    queryFn: () => qboService.balances({ from, to, basis }),
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 30,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    enabled: opts?.enabled ?? true,
    retry: false,
  });
}

/** Refresco explícito: salta el cache del backend. Lo dispara el botón "Actualizar". */
export function useQboRefreshBalances(range?: {
  from?: string | null;
  to?: string | null;
  basis?: 'issue' | 'service';
}) {
  const qc = useQueryClient();
  const from = range?.from ?? null;
  const to = range?.to ?? null;
  const basis = range?.basis ?? 'issue';
  return useMutation<QboBalancesResponse, Error, void>({
    mutationFn: () => qboService.balances({ from, to, basis, force: true }),
    onSuccess: (data) => {
      qc.setQueryData(qboQK.balances(from, to, basis), data);
      toast.success('Cartera actualizada desde QuickBooks');
    },
    onError: (e) => toast.error(e.message || 'No se pudo actualizar'),
  });
}

/** Todas las facturas y pagos de un cliente. Solo se pide con el modal abierto. */
export function useQboCustomerLedger(
  qboCustomerId: string | null,
  opts?: { from?: string | null; to?: string | null; items?: string[] }
) {
  const from = opts?.from ?? null;
  const to = opts?.to ?? null;
  const items = opts?.items ?? [];
  return useQuery<QboCustomerLedger>({
    queryKey: qboQK.customerLedger(qboCustomerId ?? '', from, to, items),
    queryFn: () => qboService.customerLedger(qboCustomerId as string, { from, to, items }),
    enabled: Boolean(qboCustomerId),
    staleTime: 1000 * 60 * 5,
    retry: false,
  });
}

/** Detalle de una factura. Solo se pide cuando el diálogo está abierto. */
export function useQboInvoice(qboId: string | null) {
  return useQuery<QboInvoiceDetail>({
    queryKey: qboQK.invoice(qboId ?? ''),
    queryFn: () => qboService.invoice(qboId as string),
    enabled: Boolean(qboId),
    staleTime: 1000 * 60 * 10,
    retry: false,
  });
}

export function useQboStoreDetail(storeId: string, opts?: { enabled?: boolean }) {
  return useQuery<QboStoreDetail>({
    queryKey: qboQK.storeDetail(storeId),
    queryFn: () => qboService.storeDetail(storeId),
    enabled: Boolean(storeId) && (opts?.enabled ?? true),
    staleTime: 1000 * 60 * 5,
    retry: false,
  });
}

/** Guarda el refresh token inicial. Se usa una vez; después el backend lo rota solo. */
export function useQboConnect() {
  const qc = useQueryClient();
  return useMutation<QboStatus, Error, string>({
    mutationFn: (refreshToken: string) => qboService.saveRefreshToken(refreshToken),
    onSuccess: (d) => {
      if (d.connected) toast.success(`Conectado a ${d.companyName || 'QuickBooks'}`);
      else toast.error(d.error || 'Token guardado, pero QuickBooks sigue sin responder');
      qc.invalidateQueries({ queryKey: ['qbo'] });
    },
    onError: (e: any) =>
      toast.error(e?.response?.data?.message || e.message || 'No se pudo guardar el token'),
  });
}

/** Catálogo de QuickBooks para el selector manual. */
export function useQboCustomers(search = '', opts?: { enabled?: boolean }) {
  return useQuery<QboCustomersResponse>({
    queryKey: qboQK.customers(search),
    queryFn: () => qboService.customers(search),
    enabled: opts?.enabled ?? true,
    staleTime: 1000 * 60 * 10,
    retry: false,
  });
}

/** Propuestas por dirección. Sin storeId, todas las tiendas sin vincular. */
export function useQboProposals(storeId?: string, opts?: { enabled?: boolean }) {
  return useQuery<QboLinkResult>({
    queryKey: qboQK.proposals(storeId),
    queryFn: () => qboService.linkCustomers(false, storeId),
    enabled: opts?.enabled ?? true,
    staleTime: 1000 * 60 * 10,
    retry: false,
  });
}

/** Vincula las de confianza 'auto'. `apply` decide si escribe o solo simula. */
export function useQboLinkCustomers() {
  const qc = useQueryClient();
  return useMutation<QboLinkResult, Error, boolean>({
    mutationFn: (apply: boolean) => qboService.linkCustomers(apply),
    onSuccess: (data) => {
      const { auto, review, none } = data.summary;
      if (data.dryRun) {
        toast.success(
          `Simulación: ${auto} automáticas, ${review} a revisar, ${none} sin candidato`
        );
        return;
      }
      toast.success(`${auto} tiendas vinculadas`);
      qc.invalidateQueries({ queryKey: ['qbo'] });
    },
    onError: (e) => toast.error(e.message || 'No se pudo vincular'),
  });
}

/** Enlace manual de una tienda a un cliente elegido a mano. */
export function useQboLinkStore(storeId: string) {
  const qc = useQueryClient();
  return useMutation<unknown, Error, string>({
    mutationFn: (qboCustomerId: string) => qboService.linkStore(storeId, qboCustomerId),
    onSuccess: () => {
      toast.success('Tienda vinculada');
      qc.invalidateQueries({ queryKey: ['qbo'] });
    },
    onError: (e: any) =>
      toast.error(e?.response?.data?.message || e.message || 'No se pudo vincular'),
  });
}

export function useQboUnlinkStore(storeId: string) {
  const qc = useQueryClient();
  return useMutation<unknown, Error, void>({
    mutationFn: () => qboService.unlinkStore(storeId),
    onSuccess: () => {
      toast.success('Vínculo eliminado');
      qc.invalidateQueries({ queryKey: ['qbo'] });
    },
    onError: (e: any) =>
      toast.error(e?.response?.data?.message || e.message || 'No se pudo quitar el vínculo'),
  });
}

/** Qué se borraría y qué entraría. Se pide antes de sincronizar, nunca después. */
export function useQboSyncPreview(storeId: string, opts?: { enabled?: boolean }) {
  return useQuery<QboSyncPreview>({
    queryKey: qboQK.syncPreview(storeId),
    queryFn: () => qboService.syncPreview(storeId),
    enabled: Boolean(storeId) && (opts?.enabled ?? false),
    // El preview de una operación destructiva no se sirve de cache: ni viejo (staleTime)
    // ni guardado para la próxima vez que se abra el diálogo (gcTime).
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: false,
    retry: false,
  });
}

/** Lo que la persona aceptó borrar y traer. Si cambia, hay que volver a confirmar. */
export const syncPreviewSignature = (p: QboSyncPreview) =>
  [p.qboCustomerId, ...[p.willDelete, p.willImport].flatMap((l) => [
    l.invoices,
    l.payments,
    l.invoicedTotal,
    l.paidTotal,
    l.pending,
  ])].join('|');

/** El preview fresco no coincide con el que se confirmó: no se borró nada. */
export class QboPreviewChangedError extends Error {
  constructor() {
    super('Los números cambiaron mientras revisabas. No se reemplazó nada: revisa de nuevo.');
    this.name = 'QboPreviewChangedError';
  }
}

/**
 * ⚠️ Destructivo: borra facturas y pagos de la tienda en Mongo.
 * Recibe el preview que la persona confirmó y, justo antes de borrar, pide uno fresco:
 * si no coincide (o no se puede pedir) no se borra nada.
 * Invalida también las keys de billing porque el panel de al lado los muestra.
 */
export function useQboSyncStore(storeId: string) {
  const qc = useQueryClient();
  return useMutation<QboSyncResult, Error, QboSyncPreview>({
    mutationFn: async (confirmed) => {
      const fresh = await qboService.syncPreview(storeId);
      if (syncPreviewSignature(fresh) !== syncPreviewSignature(confirmed)) {
        // Lo nuevo queda a la vista para revisarlo y confirmarlo otra vez.
        qc.setQueryData(qboQK.syncPreview(storeId), fresh);
        throw new QboPreviewChangedError();
      }
      return qboService.syncFromQbo(storeId);
    },
    onSuccess: (d) => {
      toast.success(
        `${d.imported.invoices} facturas y ${d.imported.payments} pagos importados ` +
          `(se borraron ${d.deleted.invoices} y ${d.deleted.payments})`
      );
      qc.invalidateQueries({ queryKey: ['qbo'] });
      qc.invalidateQueries({ queryKey: ['billing', 'store-balance', storeId] });
      qc.invalidateQueries({ queryKey: ['billing', 'store-invoices', storeId] });
      qc.invalidateQueries({ queryKey: billingQK.storePayments(storeId) });
      qc.invalidateQueries({ queryKey: ['billing', 'invoice-payments'] });
    },
    onError: (e: any) =>
      toast.error(e?.response?.data?.message || e.message || 'No se pudo sincronizar'),
  });
}

/**
 * Qué no cuadra entre lo registrado y lo facturado, por fecha de servicio.
 * Recorre todas las facturas de QuickBooks: pesado, así que no se refresca solo.
 */
export function useQboReconcile(from: string, to: string, opts?: { enabled?: boolean }) {
  return useQuery<QboReconcileResponse>({
    queryKey: qboQK.reconcile(from, to),
    queryFn: () => qboService.reconcile(from, to),
    enabled: Boolean(from && to) && (opts?.enabled ?? true),
    staleTime: 1000 * 60 * 10,
    refetchOnWindowFocus: false,
    retry: false,
  });
}

/**
 * Cuadre acumulado por tienda: recorre el libro completo de facturas, así que
 * no se refresca solo — el botón "Actualizar" pasa force para rehacer el cache.
 */
export function useQboCuadre(opts?: { enabled?: boolean }) {
  return useQuery<QboCuadreResponse>({
    queryKey: qboQK.cuadre(),
    queryFn: () => qboService.cuadre(),
    enabled: opts?.enabled ?? true,
    staleTime: 1000 * 60 * 10,
    refetchOnWindowFocus: false,
    retry: false,
  });
}

/** Cuadre mes a mes: facturado en QuickBooks vs devengado del sistema, con arrastre. */
export function useQboMonthly(from: string, to: string, month: string) {
  return useQuery<QboMonthlyResponse>({
    queryKey: qboQK.monthly(from, to, month),
    queryFn: () => qboService.monthly({ from, to, month }),
    staleTime: 1000 * 60 * 10,
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: false,
    retry: false,
  });
}

/** Refresco explícito del cuadre: rehace el cache de facturas en el backend. */
export function useQboRefreshCuadre() {
  const qc = useQueryClient();
  return useMutation<QboCuadreResponse, Error, void>({
    mutationFn: () => qboService.cuadre(true),
    onSuccess: (data) => {
      qc.setQueryData(qboQK.cuadre(), data);
      toast.success('Cuadre actualizado desde QuickBooks');
    },
    onError: (e) => toast.error(e.message || 'No se pudo actualizar el cuadre'),
  });
}

/**
 * Matriz tienda × servicio. Sale del cache de facturas del backend: la primera
 * carga en frío cuesta ~1 min, después es incremental.
 */
export function useQboServices(
  range?: { from?: string | null; to?: string | null },
  opts?: { enabled?: boolean }
) {
  const from = range?.from ?? null;
  const to = range?.to ?? null;
  return useQuery<QboServicesResponse>({
    queryKey: qboQK.services(from, to),
    queryFn: () => qboService.services({ from, to }),
    staleTime: 1000 * 60 * 10,
    gcTime: 1000 * 60 * 30,
    refetchOnWindowFocus: false,
    enabled: opts?.enabled ?? true,
    retry: false,
  });
}

/**
 * Prefacturas de la semana. Cada carga consulta QuickBooks y sweepstakes-service,
 * así que no se refresca sola: la contadora decide cuándo recalcular.
 */
export function useQboDrafts(weekStart?: string | null, opts?: { enabled?: boolean }) {
  return useQuery<QboDraftsResponse>({
    queryKey: qboQK.drafts(weekStart),
    queryFn: () => qboService.drafts(weekStart),
    enabled: opts?.enabled ?? true,
    staleTime: 1000 * 60 * 5,
    refetchOnWindowFocus: false,
    retry: false,
  });
}

/** ⚠️ Emite facturas reales. Invalida cartera y prefacturas al terminar. */
export function useQboCreateDrafts() {
  const qc = useQueryClient();
  return useMutation<
    QboCreateDraftsResult,
    Error,
    { weekStart?: string | null; storeIds?: string[] }
  >({
    mutationFn: (vars) => qboService.createDrafts(vars),
    onSuccess: (d) => {
      if (d.failed > 0) {
        toast.error(`${d.created} facturas creadas, ${d.failed} fallaron`);
      } else {
        toast.success(
          `${d.created} factura${d.created === 1 ? '' : 's'} creada${
            d.created === 1 ? '' : 's'
          } en QuickBooks`
        );
      }
      qc.invalidateQueries({ queryKey: ['qbo'] });
    },
    onError: (e: any) =>
      toast.error(e?.response?.data?.message || e.message || 'No se pudieron crear las facturas'),
  });
}

/** Reintenta lo que quedó sin empujar a QBO. También sirve de backfill del histórico. */
export function useQboRetryPending() {
  const qc = useQueryClient();
  return useMutation<QboRetryResult, Error, number | undefined>({
    mutationFn: (limit?: number) => qboService.retryPending(limit ?? 200),
    onSuccess: (d) => {
      toast.success(
        `Facturas: ${d.invoices.pushed} enviadas, ${d.invoices.failed} con error. ` +
          `Pagos: ${d.payments.pushed} enviados.`
      );
      qc.invalidateQueries({ queryKey: qboQK.balances() });
    },
    onError: (e) => toast.error(e.message || 'No se pudo reintentar'),
  });
}
