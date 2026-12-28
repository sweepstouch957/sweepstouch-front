import { todayInNY } from '@/services/rcs-matrix.service';
import type { QueueKey, Range } from './matrix-model';

/** Tonos de la píldora de estado del kit: el único lugar donde entra color. */
export type PillTone = 'neutral' | 'success' | 'warning' | 'error' | 'info';

/** Estado de un pedido o de una lista, en palabras de la tienda. */
export const STATUS_META: Record<string, { label: string; tone: PillTone }> = {
  awaiting_payment: { label: 'Sin pagar', tone: 'warning' },
  paid: { label: 'Pagado', tone: 'info' },
  preparing: { label: 'En preparación', tone: 'info' },
  ready: { label: 'Listo para entregar', tone: 'success' },
  completed: { label: 'Entregado', tone: 'neutral' },
  cancelled: { label: 'Cancelado', tone: 'error' },
  list_pending: { label: 'Lista vigente', tone: 'info' },
  list_validated: { label: 'Lista usada en caja', tone: 'success' },
  list_expired: { label: 'Lista vencida', tone: 'neutral' },
};

export function statusMeta(status: string) {
  return STATUS_META[status] || { label: status, tone: 'neutral' as const };
}

/**
 * Estado del cobro en español. El backend manda el enum de Stripe
 * ("requires_confirmation"), que en pantalla se leía como un error de sistema.
 */
const PAYMENT_LABEL: Record<string, string> = {
  requires_confirmation: 'Sin cobrar',
  processing: 'Cobro en proceso',
  succeeded: 'Cobrado',
  failed: 'Pago rechazado',
  refunded: 'Dinero devuelto',
  partially_refunded: 'Devolución parcial',
};

export function paymentLabel(status: string): string {
  return PAYMENT_LABEL[status] || status || '—';
}

/** Cada grupo de la lista: qué falta hacer con esas personas. */
export const QUEUE_META: Record<QueueKey, { label: string; hint: string }> = {
  approve: { label: 'Por aprobar', hint: 'Ya pagaron y falta revisar su pedido.' },
  prepare: { label: 'Por preparar', hint: 'Pedido aprobado: hay que juntar los productos.' },
  deliver: { label: 'Por entregar', hint: 'El pedido está listo y espera al cliente.' },
  unpaid: { label: 'Sin pagar', hint: 'Empezaron un pedido y no lo pagaron: conviene llamarles.' },
  list: { label: 'Con lista', hint: 'Hicieron su lista de compras y todavía no compran.' },
  done: { label: 'Terminados', hint: 'Entregados, cancelados o con la lista ya usada o vencida.' },
};

/** Paso siguiente de un pedido ya aprobado; null cuando no hay nada que avanzar. */
export function nextStage(status: string): { to: string; label: string } | null {
  if (status === 'paid') return { to: 'preparing', label: 'Empezar a preparar' };
  if (status === 'preparing') return { to: 'ready', label: 'Marcar como listo' };
  if (status === 'ready') return { to: 'completed', label: 'Marcar como entregado' };
  return null;
}

/** "2 h 15 min" o "3 días": cuánto hace que la persona hizo su pedido o su lista. */
export function waitingLabel(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  if (h >= 48) return `${Math.floor(h / 24)} días`;
  const m = minutes % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

/**
 * El nombre de la tienda trae la dirección pegada ("Super Supermarket 31 Memorial
 * Dr, Paterson, NJ 07505"). Se parte en el número de la calle para poder darle
 * jerarquía: nombre grande, dirección chica. Sin número, se deja tal cual.
 */
export function splitStoreTitle(name: string): { title: string; address: string } {
  const m = String(name || '').match(/^(.*?)[,\s]+(\d+\s.*)$/);
  return m && m[1].trim()
    ? { title: m[1].trim(), address: m[2].trim() }
    : { title: name || '—', address: '' };
}

/** (555) 555-5555 a partir del E.164 que manda el backend. */
export function prettyPhone(e164: string): string {
  const d = String(e164 || '').replace(/\D/g, '');
  const n = d.length === 11 && d.startsWith('1') ? d.slice(1) : d;
  if (n.length !== 10) return e164 || '—';
  return `(${n.slice(0, 3)}) ${n.slice(3, 6)}-${n.slice(6)}`;
}

/* ─── Fechas: siempre en hora de Nueva York, que es la de las tiendas ─────── */

const NY = 'America/New_York';

/** "9:00 a. m." */
export function timeShort(iso?: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleTimeString('es-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: NY,
  });
}

/** "24 sept · 9:00 a. m." — para cuando el período abarca más de un día. */
export function dateTimeShort(iso?: string | null): string {
  if (!iso) return '—';
  const day = new Date(iso).toLocaleDateString('es-US', {
    day: 'numeric',
    month: 'short',
    timeZone: NY,
  });
  return `${day} · ${timeShort(iso)}`;
}

/** Suma días a un YYYY-MM-DD sin pasar por la zona horaria del navegador. */
export function shiftYmd(ymd: string, days: number): string {
  const d = new Date(`${ymd}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Períodos de la pantalla. Se recalculan al elegirlos: "Hoy" siempre es hoy en NY. */
export const PRESETS: { key: string; label: string; range: () => Range }[] = [
  { key: 'today', label: 'Hoy', range: () => ({ from: todayInNY(), to: todayInNY() }) },
  {
    key: 'yesterday',
    label: 'Ayer',
    range: () => ({ from: shiftYmd(todayInNY(), -1), to: shiftYmd(todayInNY(), -1) }),
  },
  {
    key: '7d',
    label: '7 días',
    range: () => ({ from: shiftYmd(todayInNY(), -6), to: todayInNY() }),
  },
  {
    key: '30d',
    label: '30 días',
    range: () => ({ from: shiftYmd(todayInNY(), -29), to: todayInNY() }),
  },
];

/** Cuál de los períodos corresponde a un rango ('' si ninguno). */
export function presetKeyOf(range: Range): string {
  return (
    PRESETS.find((p) => {
      const r = p.range();
      return r.from === range.from && r.to === range.to;
    })?.key ?? ''
  );
}
