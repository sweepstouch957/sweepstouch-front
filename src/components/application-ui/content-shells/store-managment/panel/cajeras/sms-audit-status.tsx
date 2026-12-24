import type { SmsAuditRow } from '@/services/cashier.service';

export type StatusTone = 'neutral' | 'success' | 'warning' | 'error' | 'info';

/**
 * Qué pasó con el mensaje de bienvenida de un número (y con la última campaña),
 * con las palabras del panel. El color nunca va solo: siempre lleva este texto.
 */
export const SMS_STATUS: Record<string, { label: string; tone: StatusTone }> = {
  delivered: { label: 'Entregado', tone: 'success' },
  pending: { label: 'Pendiente', tone: 'info' },
  failed: { label: 'Fallido', tone: 'error' },
  undelivered: { label: 'No entregado', tone: 'error' },
  no_sms: { label: 'Sin mensaje', tone: 'neutral' },
  sent: { label: 'Enviado', tone: 'info' },
  unknown: { label: 'Desconocido', tone: 'neutral' },
};

export const INVALID_NUMBER = { label: 'Número inválido', tone: 'warning' } as const;

export type SmsFilter = 'all' | SmsAuditRow['smsStatus'] | 'invalid';

/** Un filtro por cada estado del mensaje, más «Número inválido». */
export const SMS_FILTERS: { value: SmsFilter; label: string }[] = [
  { value: 'all', label: 'Todos' },
  ...(['delivered', 'pending', 'failed', 'undelivered', 'no_sms'] as const).map((value) => ({
    value,
    label: SMS_STATUS[value].label,
  })),
  { value: 'invalid', label: INVALID_NUMBER.label },
];

export const matchesSmsFilter = (row: SmsAuditRow, filter: SmsFilter): boolean => {
  if (filter === 'all') return true;
  if (filter === 'invalid') return row.isPhoneValid === false;
  return row.smsStatus === filter;
};

/** Cuántos números hay en cada filtro, para mostrarlo en su píldora. */
export function countByFilter(rows: SmsAuditRow[]): Record<SmsFilter, number> {
  const counts = Object.fromEntries(SMS_FILTERS.map((option) => [option.value, 0])) as Record<SmsFilter, number>;
  for (const row of rows) {
    for (const option of SMS_FILTERS) {
      if (matchesSmsFilter(row, option.value)) counts[option.value] += 1;
    }
  }
  return counts;
}
