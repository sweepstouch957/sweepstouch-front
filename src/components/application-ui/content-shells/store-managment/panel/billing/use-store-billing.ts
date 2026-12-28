'use client';

import {
  billingQK,
  billingService,
  type CreateInvoicePayload,
  type RegisterPaymentPayload,
  type StoreInvoice,
  type StorePayment,
} from '@/services/billing.service';
import { qboQK } from '@/services/qbo.service';
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import toast from 'react-hot-toast';
import { billingErrorMessage } from './utils/billingErrors';
import { roundMoney } from './utils/billingFormatters';

/** Factura de la tabla: lo pagado y lo pendiente ya resueltos. `null` = no se pudo calcular. */
export type BillingInvoice = Omit<StoreInvoice, 'paid' | 'pending'> & {
  paid: number | null;
  pending: number | null;
};

export type BillingSummary = {
  totalInvoiced: number;
  totalPaid: number;
  totalPending: number;
  /** Pagó más de lo facturado: saldo a favor de la tienda. */
  creditBalance: number;
  maxDaysOverdue: number;
  /** Pagos a mano sin factura, ya restados del pendiente. `null` = no se pudieron cargar. */
  generalPaid: number | null;
};

/**
 * Lo que falta por cobrar de una factura. `null` = no aplica (cancelada) o no se sabe.
 * En las facturas espejo de QuickBooks manda el saldo menor: un pago de QuickBooks puede
 * saldar varias facturas y acá sólo queda colgado de la primera (misma regla que usa el
 * backend para la morosidad global).
 */
export function invoicePending(
  invoice: Pick<StoreInvoice, 'status' | 'total' | 'qboBalance'>,
  paid: number | null
): number | null {
  if (invoice.status === 'cancelled') return null;
  if (invoice.status === 'paid') return 0;
  if (paid == null) return null;
  const local = Math.max(0, roundMoney(invoice.total - paid));
  return invoice.qboBalance != null ? Math.min(local, Math.max(0, invoice.qboBalance)) : local;
}

/** Todo lo que cambia cuando entra una factura o un pago, incluida la tarjeta de QuickBooks. */
export function invalidateStoreBilling(qc: QueryClient, storeId: string) {
  // QuickBooks tarda segundos: se refresca aparte, sin hacer esperar a quien registró el pago.
  void qc.invalidateQueries({ queryKey: qboQK.storeDetail(storeId) });
  void qc.invalidateQueries({ queryKey: billingQK.storesBalances() });
  return Promise.all([
    qc.invalidateQueries({ queryKey: billingQK.storeBalance(storeId) }),
    qc.invalidateQueries({ queryKey: ['billing', 'store-invoices', storeId] }),
    qc.invalidateQueries({ queryKey: billingQK.storePayments(storeId) }),
    qc.invalidateQueries({ queryKey: ['billing', 'invoice-payments'] }),
  ]);
}

const NO_PAYMENTS: StorePayment[] = [];

/** Facturas, saldo y pagos de una tienda (lo registrado en Sweepstouch). */
export function useStoreBilling(storeId: string) {
  const qc = useQueryClient();

  const balance = useQuery({
    queryKey: billingQK.storeBalance(storeId),
    queryFn: () => billingService.getStoreBalance(storeId).then((r) => r.data),
  });
  const invoiceList = useQuery({
    queryKey: billingQK.storeInvoices(storeId),
    queryFn: () => billingService.listStoreInvoices(storeId).then((r) => r.data),
  });
  const storePayments = useQuery({
    queryKey: billingQK.storePayments(storeId),
    queryFn: () => billingService.listStorePayments(storeId).then((r) => r.data),
  });

  // La lista trae todas las facturas (también canceladas) pero sin lo pagado; eso viene en
  // el balance. Se cruzan acá, una sola vez.
  const invoices = useMemo<BillingInvoice[]>(() => {
    const fromBalance = new Map((balance.data?.invoices ?? []).map((i) => [i._id, i]));
    return (invoiceList.data?.invoices ?? []).map((inv) => {
      const row = fromBalance.get(inv._id);
      // El balance no incluye las canceladas: de ésas no se muestra pagado ni pendiente.
      const applied =
        balance.data && inv.status !== 'cancelled' ? roundMoney(row?.paid ?? 0) : null;
      const pending = invoicePending(inv, applied);
      // Si QuickBooks la da por saldada con un pago colgado de otra factura, lo pagado es
      // lo que ya no se debe.
      const paid =
        applied == null || pending == null
          ? applied
          : Math.max(applied, roundMoney(inv.total - pending));
      // El atraso también viene sólo en el balance. Sin nada pendiente no hay atraso.
      return { ...inv, paid, pending, daysOverdue: pending ? row?.daysOverdue ?? 0 : 0 };
    });
  }, [balance.data, invoiceList.data]);

  // Todos los pagos de la tienda, del más nuevo al más viejo.
  const payments = useMemo(
    () =>
      [...(storePayments.data?.payments ?? NO_PAYMENTS)].sort((x, y) =>
        String(y.createdAt).localeCompare(String(x.createdAt))
      ),
    [storePayments.data]
  );

  // Pagos que no están aplicados a ninguna factura ("Registrar pago" del encabezado, o un
  // pago de QuickBooks que no quedó ligado a una factura).
  const generalPayments = useMemo(
    () => payments.filter((p) => !p.invoice),
    [payments]
  );

  const summary = useMemo<BillingSummary | null>(() => {
    const b = balance.data?.balance;
    if (!b) return null;
    // Sólo se restan los pagos sin factura registrados a mano. Los que vienen de QuickBooks
    // sin factura no se tocan: su saldo real es el de la tarjeta de QuickBooks.
    const generalPaid = storePayments.data
      ? roundMoney(generalPayments.filter((p) => !p.qboId).reduce((s, p) => s + (p.amount || 0), 0))
      : null;
    const pending = roundMoney(b.totalPending - (generalPaid ?? 0));
    return {
      totalInvoiced: b.totalInvoiced,
      totalPaid: roundMoney(b.totalPaid + (generalPaid ?? 0)),
      totalPending: Math.max(0, pending),
      creditBalance: Math.max(0, -pending),
      maxDaysOverdue: pending > 0 ? b.maxDaysOverdue ?? 0 : 0,
      generalPaid,
    };
  }, [balance.data, storePayments.data, generalPayments]);

  return {
    summary,
    summaryLoading: balance.isLoading,
    summaryError: balance.isError,
    invoices,
    invoicesLoading: invoiceList.isLoading,
    invoicesError: invoiceList.isError,
    payments,
    paymentsLoading: storePayments.isLoading,
    paymentsError: storePayments.isError,
    generalPayments,
    refreshing: balance.isFetching || invoiceList.isFetching || storePayments.isFetching,
    refresh: () => void invalidateStoreBilling(qc, storeId),
  };
}

/** Crea una factura a mano. El backend también la crea en QuickBooks. */
export function useCreateInvoice(storeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateInvoicePayload) => billingService.createStoreInvoice(storeId, payload),
    onSuccess: () => {
      toast.success('Factura creada');
      return invalidateStoreBilling(qc, storeId);
    },
    onError: (e) =>
      toast.error(billingErrorMessage(e, 'No se pudo crear la factura. Inténtalo de nuevo.')),
  });
}

/** Registra un pago: aplicado a una factura (`invoiceId`) o general de la tienda. */
export function useRegisterPayment(storeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ payload, file }: { payload: RegisterPaymentPayload; file?: File }) =>
      billingService.registerStorePayment(storeId, payload, file),
    onSuccess: () => {
      toast.success('Pago registrado');
      return invalidateStoreBilling(qc, storeId);
    },
    onError: (e) =>
      toast.error(billingErrorMessage(e, 'No se pudo registrar el pago. Inténtalo de nuevo.')),
  });
}

export type StoreBilling = ReturnType<typeof useStoreBilling>;
