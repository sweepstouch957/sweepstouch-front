import type { Store, UpdateStoreBody } from '@/services/store.service';
import { z } from 'zod';
import type { StoreStatus } from './constants';
import { toInputDate } from './dates';

/* ══════════ Valores del formulario ══════════ */

/**
 * Lo que edita el perfil. Fechas como día de calendario (`YYYY-MM-DD`, '' = sin
 * fecha) y coordenadas como texto: así "-" o "-73." se pueden escribir, y sólo
 * pasan a la tienda cuando las dos son un número válido.
 */
export interface ProfileFormValues {
  name: string;
  image: string;
  storePhoto: string;
  slug: string;
  phoneNumber: string;
  email: string;
  businessType: string;
  status: StoreStatus;
  inactiveReason: string;
  suspendedReason: string;
  cancelContractReason: string;
  aniversaryStore: string;
  socialLinks: { facebook: string; instagram: string; website: string };

  address: string;
  zipCode: string;
  lng: string;
  lat: string;

  type: string;
  membershipType: string;
  paymentMethod: string;
  startContractDate: string;
  billingNextDate: string;
  billingLastPeriodEnd: string;
  creditStatus: string;
  circularss: boolean;
  circularssUrl: string;

  infobipSenderId: string;
  infobipShortcode: string;
  campaignShortCode: boolean;

  kioskTabletStatus: string;
  kioskTabletDate: string;
  kioskTabletQuantity: string;

  contactInfo: NonNullable<Store['contactInfo']>;
  pauseHistory: NonNullable<Store['pauseHistory']>;
  contracts: NonNullable<Store['contracts']>;
}

/* ══════════ Coordenadas ══════════ */

/** [lng, lat] válido. [0, 0] es el default del schema ("sin pin"), no un lugar. */
const isValidLngLat = (coords: unknown): coords is [number, number] => {
  if (!Array.isArray(coords) || coords.length !== 2) return false;
  const [lng, lat] = coords;
  return (
    Number.isFinite(lng) &&
    Number.isFinite(lat) &&
    lng >= -180 &&
    lng <= 180 &&
    lat >= -90 &&
    lat <= 90 &&
    !(lng === 0 && lat === 0)
  );
};

/** El pin guardado de la tienda, o `null` si no tiene. */
export const storeCoords = (store: Pick<Store, 'location'>): [number, number] | null =>
  isValidLngLat(store.location?.coordinates) ? store.location.coordinates : null;

const toNumber = (text: string) => (text.trim() === '' ? NaN : Number(text));

/** Las dos coordenadas escritas, si ya forman un punto válido. */
export const parseCoords = (lng: string, lat: string): [number, number] | null => {
  const coords = [toNumber(lng), toNumber(lat)];
  return isValidLngLat(coords) ? coords : null;
};

/* ══════════ Tienda → formulario ══════════ */

export const buildProfileValues = (store: Store): ProfileFormValues => {
  const coords = storeCoords(store);
  return {
    name: store.name || '',
    image: store.image || '',
    storePhoto: store.storePhoto || '',
    slug: store.slug ?? '',
    phoneNumber: store.phoneNumber || '',
    email: store.email || '',
    // Rubro (súper, restaurante…). `type` es el PLAN: son dos campos distintos.
    businessType: store.businessType || 'unknown',
    status: store.status || (store.active ? 'active' : 'inactive'),
    inactiveReason: store.inactiveReason || '',
    suspendedReason: store.suspendedReason || '',
    cancelContractReason: store.cancelContractReason || '',
    aniversaryStore: toInputDate(store.aniversaryStore),
    socialLinks: {
      facebook: store.socialLinks?.facebook ?? '',
      instagram: store.socialLinks?.instagram ?? '',
      website: store.socialLinks?.website ?? '',
    },

    address: store.address || '',
    zipCode: store.zipCode || '',
    lng: coords ? String(coords[0]) : '',
    lat: coords ? String(coords[1]) : '',

    type: store.type || 'free',
    membershipType: store.membershipType ?? 'semanal',
    paymentMethod: store.paymentMethod ?? 'card',
    startContractDate: toInputDate(store.startContractDate),
    billingNextDate: toInputDate(store.billingNextDate),
    billingLastPeriodEnd: toInputDate(store.billingLastPeriodEnd),
    creditStatus: store.creditStatus || 'ok',
    circularss: store.circularss ?? false,
    circularssUrl: store.circularssUrl || '',

    infobipSenderId: store.infobipSenderId || '',
    infobipShortcode: store.infobipShortcode || '',
    campaignShortCode: !!store.campaignShortCode,

    kioskTabletStatus: store.kioskTabletStatus ?? 'sin_instalar',
    kioskTabletDate: toInputDate(store.kioskTabletDate),
    kioskTabletQuantity:
      store.kioskTabletQuantity == null ? '' : String(store.kioskTabletQuantity),

    contactInfo: store.contactInfo ?? [],
    pauseHistory: store.pauseHistory ?? [],
    contracts: store.contracts ?? [],
  };
};

/* ══════════ Formulario → PATCH (sólo lo que cambió) ══════════ */

/** Campos que viajan tal cual están en el formulario. */
const PLAIN_KEYS = [
  'name',
  'address',
  'zipCode',
  'type',
  'businessType',
  'email',
  'phoneNumber',
  'infobipSenderId',
  'infobipShortcode',
  'campaignShortCode',
  'membershipType',
  'paymentMethod',
  'circularss',
  'cancelContractReason',
  'status',
  'inactiveReason',
  'suspendedReason',
  'creditStatus',
  'kioskTabletStatus',
  'slug',
  'image',
  'storePhoto',
] as const satisfies readonly (keyof ProfileFormValues)[];

/** Fechas que el backend recibe como día (`YYYY-MM-DD`) o null. */
const DAY_KEYS = ['billingNextDate', 'billingLastPeriodEnd', 'kioskTabletDate'] as const;

/** Listas: se comparan enteras y, si cambiaron, se mandan enteras. */
const LIST_KEYS = ['contactInfo', 'pauseHistory', 'contracts'] as const;

const sameJson = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/**
 * El PATCH de un guardado: sólo lo que la persona cambió. Función pura.
 *
 * Compara formulario contra formulario: `baseline` (la tienda que se abrió a
 * editar) pasa por `buildProfileValues`, así un campo que la tienda no tiene y
 * el formulario muestra con su valor por defecto ("Free", "Semanal"…) no cuenta
 * como cambio. Comparar contra la tienda cruda escribía esos defaults —que
 * nadie eligió— la primera vez que se guardaba cualquier tarjeta.
 */
export const buildProfilePatch = (baseline: Store, values: ProfileFormValues): UpdateStoreBody => {
  const base = buildProfileValues(baseline);
  const patch: UpdateStoreBody = {};
  // Escritura por clave dinámica (las claves fijas de abajo sí van tipadas).
  const put = (key: string, value: unknown) => {
    (patch as Record<string, unknown>)[key] = value;
  };

  PLAIN_KEYS.forEach((key) => {
    if (base[key] !== values[key]) put(key, values[key]);
  });

  // `active` acompaña al estado: sólo se toca cuando el estado cambia.
  if (patch.status !== undefined) {
    const active = values.status === 'active';
    if (Boolean(baseline.active) !== active) patch.active = active;
  }

  const circularssUrl = values.circularssUrl.trim();
  if (base.circularssUrl.trim() !== circularssUrl) patch.circularssUrl = circularssUrl || null;

  if (base.startContractDate !== values.startContractDate) {
    patch.startContractDate = values.startContractDate
      ? new Date(values.startContractDate).toISOString()
      : null;
  }
  if (base.aniversaryStore !== values.aniversaryStore) {
    patch.aniversaryStore = values.aniversaryStore
      ? new Date(`${values.aniversaryStore}T00:00:00.000Z`)
      : null;
  }
  DAY_KEYS.forEach((key) => {
    if (base[key] !== values[key]) put(key, values[key] || null);
  });

  if (base.kioskTabletQuantity !== values.kioskTabletQuantity) {
    patch.kioskTabletQuantity =
      values.kioskTabletQuantity === '' ? null : Number(values.kioskTabletQuantity);
  }

  // El pin sólo viaja completo y válido: media coordenada no mueve la tienda.
  const coords = parseCoords(values.lng, values.lat);
  const saved = storeCoords(baseline);
  if (coords && (!saved || saved[0] !== coords[0] || saved[1] !== coords[1])) {
    patch.location = { type: 'Point', coordinates: coords };
  }

  if (!sameJson(base.socialLinks, values.socialLinks)) patch.socialLinks = { ...values.socialLinks };

  LIST_KEYS.forEach((key) => {
    if (!sameJson(base[key], values[key] ?? [])) put(key, values[key] ?? []);
  });

  return patch;
};

/* ══════════ Validación ══════════ */

const validCoordinate = (text: string, limit: number) => {
  const value = toNumber(text);
  return Number.isFinite(value) && Math.abs(value) <= limit;
};

/**
 * Reglas que bloquean el guardado. Son pocas a propósito: el formulario cubre
 * varias tarjetas y sólo una está abierta, así que una regla que un dato viejo
 * ya incumpla trabaría el guardado de una tarjeta que no la muestra.
 */
export const profileSchema = z
  .object({ name: z.string(), lng: z.string(), lat: z.string() })
  .passthrough()
  .superRefine((values, ctx) => {
    if (!values.name.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['name'],
        message: 'El nombre de la tienda es obligatorio.',
      });
    }
    // Sin pin (las dos vacías) es válido; a medias o fuera de rango, no.
    if (!values.lng.trim() && !values.lat.trim()) return;
    if (!validCoordinate(values.lng, 180)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['lng'],
        message: 'Longitud entre -180 y 180.',
      });
    }
    if (!validCoordinate(values.lat, 90)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['lat'],
        message: 'Latitud entre -90 y 90.',
      });
    }
  });

/** Cambios que rompen enlaces o apagan la tienda: se confirman antes de guardar. */
export const isSensitivePatch = (patch: UpdateStoreBody) =>
  patch.slug !== undefined || patch.status === 'cancelled';
