export const documentDate = (value: string, locale = 'en-US') =>
  value
    ? new Date(`${value}T12:00:00`).toLocaleDateString(locale, {
        day: 'numeric',
        month: locale === 'es' ? 'short' : 'long',
        year: 'numeric',
      })
    : '—';
export const PAYMENT_TERMS: Record<string, string> = {
  'Al firmar el contrato': 'Upon signing',
  'Al completar la instalación': 'Upon installation',
  'Anticipo y saldo al instalar': 'Deposit + balance on installation',
  'Según acuerdo con el cliente': 'Per agreement',
};
