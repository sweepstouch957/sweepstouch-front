import { format } from 'date-fns';
import type { CashierRankingItem } from '@/services/cashier.service';

export type PhoneAudit = NonNullable<CashierRankingItem['phoneAudit']>;

/** Un solo criterio para el % de teléfonos inválidos: ranking, tabla y detalle. */
export const invalidRateColor = (percent: number): 'error' | 'warning' | 'success' =>
  percent > 15 ? 'error' : percent > 5 ? 'warning' : 'success';

/** Estado del SMS de registro (y del cruce con la última campaña), en español. */
export const SMS_STATUS_LABEL: Record<string, string> = {
  delivered: 'Entregado',
  pending: 'Pendiente',
  failed: 'Fallido',
  undelivered: 'No entregado',
  no_sms: 'Sin SMS',
  sent: 'Enviado',
  unknown: 'Desconocido',
};

export const phoneValidLabel = (valid: boolean | null | undefined): string =>
  valid === true ? 'Válido' : valid === false ? 'Inválido' : 'Sin validar';

export const formatPoints = (points?: number): string =>
  typeof points === 'number' ? points.toLocaleString('es', { maximumFractionDigits: 1 }) : '—';

/** Fecha y hora en formato día/mes; '—' si falta o no es una fecha. */
export function formatDateTime(value?: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : format(date, 'dd/MM/yyyy HH:mm');
}

/** Puesto en el ranking (1 = primero) de la fila `index` de la página `page` (desde 0). */
export const rankOf = (page: number, limit: number, index: number): number => page * limit + index + 1;
