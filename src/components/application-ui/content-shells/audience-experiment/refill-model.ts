import type {
  AudienceExperimentConfig,
  AudienceRefillRow,
  SaveAudienceExperimentDto,
} from '@/services/audienceExperiment.service';
import { textHas } from '@/utils/text';
import { z } from 'zod';

export type RefillTab = 'stores' | 'sources' | 'settings';

export const REFILL_TABS: ReadonlyArray<{ value: RefillTab; label: string }> = [
  { value: 'stores', label: 'Tiendas que reciben' },
  { value: 'sources', label: 'De dónde salen' },
  { value: 'settings', label: 'Ajustes' },
];

export const num = (n: number) => Number(n || 0).toLocaleString('es-US');

/** "2026-12" → "diciembre de 2026". */
export function monthLabel(period: string) {
  const [year, month] = period.split('-').map(Number);
  if (!year || !month) return period;
  return new Date(year, month - 1, 1).toLocaleDateString('es', { month: 'long', year: 'numeric' });
}

export type RefillTotals = {
  purged: number;
  quota: number;
  added: number;
  today: number;
  /** Tiendas que perdieron al menos un cliente este mes. */
  storesWithLoss: number;
  /** Tiendas a las que hoy les toca recibir. */
  storesToday: number;
};

export function refillTotals(stores: AudienceRefillRow[]): RefillTotals {
  const sum = (key: 'purged' | 'quota' | 'added' | 'today') =>
    stores.reduce((total, store) => total + store[key], 0);
  return {
    purged: sum('purged'),
    quota: sum('quota'),
    added: sum('added'),
    today: sum('today'),
    storesWithLoss: stores.filter((store) => store.purged > 0).length,
    storesToday: stores.filter((store) => store.today > 0).length,
  };
}

export const filterStores = (stores: AudienceRefillRow[], search: string) =>
  search ? stores.filter((store) => textHas(store.name, search)) : stores;

/**
 * Por qué no se puede reponer ahora, en palabras. `null` = sí se puede. Es la misma
 * condición que apaga el botón: así nunca queda un botón gris sin explicación.
 */
export function runBlockedReason({
  active,
  ranToday,
  today,
}: {
  active: boolean;
  ranToday: boolean;
  today: number;
}): string | null {
  if (!active) return 'El relleno está apagado. Para reponer, enciéndelo en Ajustes y guarda.';
  if (ranToday) return 'Hoy ya se repuso. Mañana vuelve a tocar.';
  if (!today) return 'Hoy no toca reponer nada.';
  return null;
}

/* ─── Ajustes ─────────────────────────────────────────────────────────────── */

export type StoreOption = { _id: string; name: string };

// A mano y no con `z.infer`: sin `strict` zod infiere todos los campos como opcionales.
export type RefillSettingsValues = {
  active: boolean;
  sources: StoreOption[];
  threshold: number;
  extraPct: number;
  startDate: string;
};

const amount = z.number({ invalid_type_error: 'Escribe un número' });

export const refillSettingsSchema = z.object({
  active: z.boolean(),
  sources: z
    .array(z.object({ _id: z.string(), name: z.string() }))
    .min(1, 'Elige al menos una tienda de origen'),
  threshold: amount.min(100, 'El mínimo es 100'),
  extraPct: amount.min(0, 'Va de 0 a 100').max(100, 'Va de 0 a 100'),
  startDate: z.string().min(1, 'Elige el día'),
});

export function settingsDefaults(config: AudienceExperimentConfig): RefillSettingsValues {
  return {
    active: config.active,
    sources: (config.sources ?? []).map((source) => ({ _id: source.storeId, name: source.name })),
    threshold: config.threshold,
    extraPct: config.extraPct ?? 2,
    startDate: config.startDate
      ? config.startDate.slice(0, 10)
      : new Date().toISOString().slice(0, 10),
  };
}

/** Lo que se manda al guardar: el día elegido viaja como la medianoche local. */
export function toSaveDto(values: RefillSettingsValues): SaveAudienceExperimentDto {
  return {
    active: values.active,
    sourceStoreIds: values.sources.map((source) => source._id),
    threshold: Number(values.threshold),
    extraPct: Number(values.extraPct),
    startDate: values.startDate ? new Date(`${values.startDate}T00:00:00`).toISOString() : null,
  };
}
