import type { MatrixRow } from '@/services/rcs-matrix.service';
import {
  phoneKey,
  type ShopperPhoneStatus,
  type ShopperSendTarget,
} from '@/services/shopper-whatsapp.service';
import { splitStoreTitle, type PillTone } from './constants';
import type { PersonRow } from './matrix-model';

/* ─── Qué pasó con el WhatsApp automático de una persona ─────────────────── */

export type WaState = 'unsent' | 'sent' | '1' | '2' | '3' | 'text';

/** Los que dijeron algo (1, 2, 3 o un texto): son a los que se llama. */
export const ANSWERED: readonly WaState[] = ['1', '2', '3', 'text'];

/**
 * El saludo automático ofrece 3 opciones (whatsapp-bot-service/shopperTemplates.js):
 * 1 va esta semana · 2 no sabe todavía · 3 sólo está mirando.
 */
export const WA_META: Record<WaState, { label: string; hint: string; tone: PillTone }> = {
  unsent: {
    label: 'Sin mensaje',
    hint: 'Todavía no se le ha enviado el WhatsApp.',
    tone: 'neutral',
  },
  sent: {
    label: 'No ha contestado',
    hint: 'Se les envió el WhatsApp y todavía no contestan.',
    tone: 'neutral',
  },
  '1': {
    label: 'Va esta semana',
    hint: 'Contestaron 1: dijeron que van a la tienda esta semana.',
    tone: 'success',
  },
  '2': {
    label: 'No sabe todavía',
    hint: 'Contestaron 2: todavía no saben si van.',
    tone: 'warning',
  },
  '3': {
    label: 'Solo está mirando',
    hint: 'Contestaron 3: solo estaban mirando.',
    tone: 'neutral',
  },
  text: {
    label: 'Escribió otra cosa',
    hint: 'Escribieron algo distinto de 1, 2 o 3. Abre su ficha para leerlo.',
    tone: 'info',
  },
};

export function waState(s?: ShopperPhoneStatus): WaState {
  if (!s) return 'unsent';
  if (s.option) return String(s.option) as WaState;
  if (s.repliedAt) return 'text';
  return s.sentAt ? 'sent' : 'unsent';
}

/* ─── Envío ─────────────────────────────────────────────────────────────── */

export function rowToTarget(r: MatrixRow): ShopperSendTarget {
  return {
    phone: r.customerPhone,
    name: r.customerName,
    customerId: r.customerId,
    storeSlug: r.storeSlug,
    storeName: splitStoreTitle(r.storeName).title,
    storePhone: r.storePhone,
    storeId: r.storeId,
  };
}

/** A quién se le va a escribir y cuántos de ellos ya recibieron el saludo. */
export interface SendBatch {
  targets: ShopperSendTarget[];
  alreadySent: number;
}

/**
 * Arma el envío a partir de las personas elegidas: una por teléfono (su fila
 * principal) y sin los que no tienen número.
 */
export function buildSendBatch(
  people: PersonRow[],
  status?: Record<string, ShopperPhoneStatus>
): SendBatch {
  const rows = people.map((p) => p.lead).filter((r) => r.customerPhone);
  return {
    targets: rows.map(rowToTarget),
    alreadySent: rows.filter((r) => status?.[phoneKey(r.customerPhone)]?.sentAt).length,
  };
}

/**
 * Mismo texto que manda el bot (shopperTemplates.greetingTemplate), sólo para que se vea
 * antes de enviarlo. Los datos de la lista los pone el bot por cliente al enviar.
 */
export function previewGreeting(name: string, store: string) {
  // Misma regla que firstName() del bot: "PALTON" sale como "Palton"; basura ("Demo", "Customer") sin nombre.
  const w = (name || '').trim().split(/\s+/)[0] || '';
  const junk = ['demo', 'customer', 'cliente', 'vip', 'test', 'na', 'n/a', 'unknown'];
  const first =
    w.length < 2 || !/^[a-záéíóúüñ'-]+$/i.test(w) || junk.includes(w.toLowerCase())
      ? ''
      : w[0].toUpperCase() + w.slice(1).toLowerCase();
  return (
    `Hi${first ? ` ${first}` : ''} 👋

` +
    `Your list at ${store || 'your supermarket'} is saved with [N] items and an estimated savings of $[X].

` +
    `💰 Your savings: $[X]
⭐ Points when validated: +[N] pts
⏱ Valid until: [date]

` +
    `Are you visiting the store this week? Reply:

` +
    `1️⃣ Yes, I'm going this week
2️⃣ Not sure yet
3️⃣ Just browsing`
  );
}
