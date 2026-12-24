'use client';

import type { QboStoreDetail } from '@/services/qbo.service';
import { useQboStoreDetail } from '@hooks/fetching/qbo/useQbo';
import type { OpenDebt } from './debt-age';
import type { StoreBilling } from './use-store-billing';

/** Qué se sabe del vínculo de la tienda con QuickBooks. */
export type QboLink = 'loading' | 'linked' | 'unlinked' | 'error';

/** Lo que muestra «Debe hoy», venga de QuickBooks o de lo registrado aquí. */
export type DebtView = {
  amount: number;
  openCount: number;
  debts: OpenDebt[];
  maxDaysOverdue: number;
  lastPayment: { amount: number; date?: string | null } | null;
};

type LinkedDetail = Extract<QboStoreDetail, { linked: true }>;

/** "Sin vincular" sólo cuando QuickBooks respondió que no lo está: con error no se sabe. */
export function qboLinkOf(detail: {
  isLoading: boolean;
  isError: boolean;
  data?: QboStoreDetail;
}): QboLink {
  if (detail.isLoading) return 'loading';
  if (detail.isError || !detail.data) return 'error';
  return detail.data.linked ? 'linked' : 'unlinked';
}

export function qboDebtView(detail: LinkedDetail): DebtView {
  return {
    amount: detail.balance,
    openCount: detail.openInvoices,
    debts: detail.invoices
      .filter((i) => i.balance > 0)
      .map((i) => ({ amount: i.balance, date: i.txnDate })),
    maxDaysOverdue: detail.maxDaysOverdue,
    lastPayment: detail.lastPayment,
  };
}

export function localDebtView(
  billing: Pick<StoreBilling, 'summary' | 'invoices' | 'payments'>
): DebtView | null {
  if (!billing.summary) return null;
  const open = billing.invoices.filter((i) => (i.pending ?? 0) > 0);
  const last = billing.payments[0];
  return {
    amount: billing.summary.totalPending,
    openCount: open.length,
    debts: open.map((i) => ({ amount: i.pending ?? 0, date: i.createdAt })),
    maxDaysOverdue: billing.summary.maxDaysOverdue,
    lastPayment: last ? { amount: last.amount, date: last.createdAt } : null,
  };
}

/**
 * Cuánto debe la tienda hoy. Manda QuickBooks (ahí están también los cargos que el
 * contador emite a mano); si la tienda no está conectada o QuickBooks no responde, se
 * muestra lo registrado en Sweepstouch y se dice de dónde sale la cifra.
 */
export function useDebtToday(storeId: string, billing: StoreBilling) {
  const detail = useQboStoreDetail(storeId);
  const link = qboLinkOf(detail);
  const linked = link === 'linked' && detail.data?.linked ? detail.data : null;

  const view = linked ? qboDebtView(linked) : link === 'loading' ? null : localDebtView(billing);
  const loading = link === 'loading' || (!linked && billing.summaryLoading);

  return {
    link,
    view,
    state: loading ? ('loading' as const) : view ? ('ready' as const) : ('error' as const),
    /** Cuándo se trajo el dato de QuickBooks (0 = nunca). */
    updatedAt: detail.dataUpdatedAt,
    retryQbo: () => void detail.refetch(),
  };
}
