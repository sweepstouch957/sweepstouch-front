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

export type InvoiceStateTone = 'neutral' | 'success' | 'warning' | 'error' | 'info';

/**
 * El estado de la tabla de facturas, con el vencimiento incluido: no es lo mismo una
 * factura abierta que una que ya se pasó de fecha.
 */
export function invoiceState(invoice: {
  status: InvoiceStatus;
  daysOverdue?: number;
}): { label: string; tone: InvoiceStateTone } {
  const late = (invoice.daysOverdue ?? 0) > 0;
  switch (invoice.status) {
    case 'paid':
      return { label: 'Pagada', tone: 'success' };
    case 'cancelled':
      return { label: 'Cancelada', tone: 'neutral' };
    case 'partial':
      return late
        ? { label: 'Vencida · pago parcial', tone: 'error' }
        : { label: 'Pago parcial', tone: 'warning' };
    case 'open':
      return late ? { label: 'Vencida', tone: 'warning' } : { label: 'Abierta', tone: 'info' };
    default:
      return { label: 'Sin estado', tone: 'neutral' };
  }
}

/** "#1287 · Campañas 14–20 dic": como se nombra una factura en las tablas. */
export function invoiceLabel(invoice: {
  _id: string;
  invoiceNumber?: string;
  items?: Array<{ description?: string }>;
}): string {
  const number = `#${invoice.invoiceNumber || invoice._id.slice(-6)}`;
  const description = invoice.items?.[0]?.description;
  return description ? `${number} · ${description}` : number;
}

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
