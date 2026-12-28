'use client';

import { billingQK, billingService, type StorePayment } from '@/services/billing.service';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

const NO_PAYMENTS: StorePayment[] = [];

/** Pagos aplicados a una factura. El total pagado es la suma de esos pagos. */
export function useInvoicePayments(invoiceId?: string) {
  const query = useQuery({
    queryKey: billingQK.invoicePayments(invoiceId ?? 'unknown'),
    enabled: Boolean(invoiceId),
    queryFn: () => billingService.listInvoicePayments(invoiceId as string).then((r) => r.data),
  });

  const payments = query.data?.payments ?? NO_PAYMENTS;
  const totalPaid = useMemo(
    () => Math.round(payments.reduce((sum, p) => sum + (p.amount || 0), 0) * 100) / 100,
    [payments]
  );

  return { ...query, payments, totalPaid, count: payments.length };
}
