import type { InvoiceStatus, StorePaymentMethod } from '@/services/billing.service';

export const BILLING_CURRENCY = 'USD';

const INVOICE_STATUS: Record<
  InvoiceStatus,
  { label: string; color: 'success' | 'warning' | 'error' | 'default' }
> = {
  open: { label: 'Sin pagar', color: 'error' },
  partial: { label: 'Pago parcial', color: 'warning' },
  paid: { label: 'Pagada', color: 'success' },
  cancelled: { label: 'Cancelada', color: 'default' },
};

export const invoiceStatusMeta = (status: InvoiceStatus) =>
  INVOICE_STATUS[status] ?? { label: 'Sin estado', color: 'default' as const };

export const PAYMENT_METHODS: Array<{ value: StorePaymentMethod; label: string }> = [
  { value: 'cash', label: 'Efectivo' },
  { value: 'wire', label: 'Wire' },
  { value: 'transfer', label: 'Transferencia' },
  { value: 'card', label: 'Tarjeta' },
  { value: 'check', label: 'Cheque' },
  { value: 'other', label: 'Otro' },
];

export const paymentMethodLabel = (method?: string) =>
  PAYMENT_METHODS.find((m) => m.value === method)?.label ?? 'Otro';
