import type { ReferralRewardConfig } from '@/services/sweepstakes.service';
import { z } from 'zod';

/** Lo que trae una tienda que nunca configuró la recompensa (igual a los defaults del backend). */
export const REFERRAL_DEFAULTS = {
  title: '$10 OFF',
  amount: 10,
  minPurchase: 100,
  invitesRequired: 5,
  validDays: 30,
} as const;

export const MAX_INVITES = 10;

/** Imagen de un formulario: la URL ya guardada y, si se eligió otra, el archivo por subir. */
const imageSchema = z.object({
  url: z.string(),
  file: z.custom<File | null>(),
});

export type ImageValue = z.infer<typeof imageSchema>;

/** Campo numérico: vacío llega como NaN y se rechaza con un mensaje, no se "corrige" solo. */
const numberField = () =>
  z.number({ invalid_type_error: 'Escribe un número.', required_error: 'Escribe un número.' });

export const referralRewardSchema = z.object({
  title: z.string().refine((v) => v.trim().length > 0, 'Escribe el nombre del cupón.'),
  amount: numberField().positive('El descuento debe ser mayor a 0.'),
  minPurchase: numberField().min(0, 'No puede ser negativo.'),
  message: z.string(),
  shareMessage: z.string(),
  terms: z.string(),
  referredBonusCoupon: z.boolean(),
  invitesRequired: numberField()
    .int('Debe ser un número entero.')
    .min(1, 'Mínimo 1 amigo.')
    .max(MAX_INVITES, `Máximo ${MAX_INVITES} amigos.`),
  validDays: numberField().int('Debe ser un número entero.').min(1, 'Mínimo 1 día.'),
  allowRepeatPhones: z.boolean(),
  image: imageSchema,
  bannerDesktop: imageSchema,
  bannerMobile: imageSchema,
});

export type ReferralRewardFormValues = z.infer<typeof referralRewardSchema>;

const image = (url?: string): ImageValue => ({ url: url || '', file: null });

export const toFormValues = (config?: ReferralRewardConfig | null): ReferralRewardFormValues => ({
  title: config?.title ?? REFERRAL_DEFAULTS.title,
  amount: config?.amount ?? REFERRAL_DEFAULTS.amount,
  minPurchase: config?.minPurchase ?? REFERRAL_DEFAULTS.minPurchase,
  message: config?.message || '',
  shareMessage: config?.shareMessage || '',
  terms: config?.terms || '',
  referredBonusCoupon: config?.referredBonusCoupon !== false,
  invitesRequired: config?.invitesRequired ?? REFERRAL_DEFAULTS.invitesRequired,
  validDays: config?.validDays ?? REFERRAL_DEFAULTS.validDays,
  allowRepeatPhones: config?.allowRepeatPhones !== false,
  image: image(config?.imageUrl),
  bannerDesktop: image(config?.bannerDesktopUrl),
  bannerMobile: image(config?.bannerMobileUrl),
});

/** Estado de un cupón emitido, ya resuelto para pintar. */
export type RewardState = 'redeemed' | 'cancelled' | 'expired' | 'pending';

export const REWARD_STATE_LABEL: Record<RewardState, string> = {
  redeemed: 'Canjeado',
  cancelled: 'Cancelado',
  expired: 'Vencido',
  pending: 'Pendiente',
};

export const rewardState = (reward: { status: string; expiresAt?: string }): RewardState => {
  if (reward.status === 'redeemed') return 'redeemed';
  if (reward.status === 'cancelled') return 'cancelled';
  return reward.expiresAt && new Date(reward.expiresAt) < new Date() ? 'expired' : 'pending';
};

/** Tope del listado de cupones en el backend: con esa cantidad la lista puede venir cortada. */
export const REWARDS_LIMIT = 500;

export interface CustomerCoupons {
  count: number;
  /** Estado del cupón más reciente. */
  last: RewardState;
}

/**
 * Cupones por cliente, a partir de la lista de cupones emitidos (viene del más
 * nuevo al más viejo). Con la lista cortada los conteos quedarían cortos, así
 * que no se calcula nada: es mejor no mostrar el dato que mostrar uno falso.
 */
export const couponsByCustomer = (
  rewards?: Array<{ customer: string; status: string; expiresAt?: string }>
): Map<string, CustomerCoupons> | null => {
  if (!rewards || rewards.length >= REWARDS_LIMIT) return null;
  const byCustomer = new Map<string, CustomerCoupons>();
  rewards.forEach((reward) => {
    const seen = byCustomer.get(reward.customer);
    if (seen) seen.count += 1;
    else byCustomer.set(reward.customer, { count: 1, last: rewardState(reward) });
  });
  return byCustomer;
};
