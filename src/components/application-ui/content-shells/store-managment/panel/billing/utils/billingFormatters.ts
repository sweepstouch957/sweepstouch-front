// Formato de dinero y fechas de la facturación de la tienda. Un solo lugar para todo el panel.

export const formatMoney = (n: number | undefined | null, currency = 'USD') => {
  if (n == null) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(n);
};

/** dd/mm/aaaa, igual que la tarjeta de QuickBooks que va al lado. */
export const formatDate = (iso?: string | Date) => {
  if (!iso) return '—';
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('es', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

/** Redondeo a centavos: las sumas de pagos no deben arrastrar 0.30000000000000004. */
export const roundMoney = (n: number) => Math.round(n * 100) / 100;
