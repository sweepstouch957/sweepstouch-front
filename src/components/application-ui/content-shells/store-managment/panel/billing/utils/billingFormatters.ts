// Formato de dinero y fechas de la facturación de la tienda. Un solo lugar para todo el panel.

export const formatMoney = (n: number | undefined | null, currency = 'USD') => {
  if (n == null) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(n);
};

/**
 * QuickBooks manda el día suelto (YYYY-MM-DD, sin zona): `new Date()` lo leería como UTC
 * y en América restaría un día. Ese caso se arma a mano; el resto es una fecha normal.
 */
export const parseDay = (iso: string) => {
  const [y, m, d] = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.split('-').map(Number) : [];
  return y ? new Date(y, m - 1, d) : new Date(iso);
};

/** "2 dic 2026": corto y sin ambigüedad entre día y mes. */
export const formatDate = (iso?: string | Date | null) => {
  if (!iso) return '—';
  const d = typeof iso === 'string' ? parseDay(iso) : iso;
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' });
};

/** "hoy, 2:14 p. m." o "2 dic 2026, 2:14 p. m.": el momento en que se trajo un dato. */
export const formatMoment = (timestamp: number, now = new Date()) => {
  const d = new Date(timestamp);
  const time = d.toLocaleTimeString('es', { hour: 'numeric', minute: '2-digit', hour12: true });
  return d.toDateString() === now.toDateString() ? `hoy, ${time}` : `${formatDate(d)}, ${time}`;
};

/** Redondeo a centavos: las sumas de pagos no deben arrastrar 0.30000000000000004. */
export const roundMoney = (n: number) => Math.round(n * 100) / 100;
