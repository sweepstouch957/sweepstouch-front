import type { Store, UpdateStoreBody } from '@/services/store.service';
import { z } from 'zod';

export type HeaderStyle = 'classic' | 'modern' | 'minimal' | 'bold';

/** Los cinco colores del tema, en el orden en que se muestran. */
export const COLOR_FIELDS = [
  {
    name: 'primaryColor',
    label: 'Color primario',
    description: 'Header, botones principales y stepper',
  },
  {
    name: 'primaryDark',
    label: 'Color primario oscuro',
    description: 'Gradiente del hero y sombras de botón',
  },
  {
    name: 'accentColor',
    label: 'Color de acento',
    description: 'Badges, fechas y elementos destacados',
  },
  {
    name: 'textOnPrimary',
    label: 'Texto sobre primario',
    description: 'Color del texto encima de botones y header',
  },
  { name: 'footerBg', label: 'Fondo del footer', description: 'Fondo de la sección inferior' },
] as const;

export type ColorName = (typeof COLOR_FIELDS)[number]['name'];

export const HEADER_STYLE_LABEL: Record<HeaderStyle, string> = {
  classic: 'Clásico',
  modern: 'Moderno',
  minimal: 'Minimalista',
  bold: 'Destacado',
};

/** Lo que edita "Marca y arte". El logo lleva su archivo pendiente: se sube al guardar. */
export interface BrandFormValues extends Record<ColorName, string> {
  /** Id de la marca del catálogo; '' = sin marca. */
  brand: string;
  logo: { url: string; file: File | null };
  ctaText: string;
  footerText: string;
  headerStyle: HeaderStyle;
}

/**
 * Los mismos valores por defecto del modelo `Store.mmsTheme` del backend. Son
 * colores y textos que se guardan en la base y ve el cliente final (en inglés,
 * como los mensajes): no son colores de esta interfaz.
 */
export const THEME_DEFAULTS = {
  primaryColor: '#DC1F26',
  primaryDark: '#B01820',
  accentColor: '#FFD700',
  textOnPrimary: '#FFFFFF',
  footerBg: '#333333',
  ctaText: 'SHOW THIS AT CHECKOUT:',
  footerText: 'Powered by Sweepstouch | Unsubscribe: Reply STOP',
  headerStyle: 'classic' as HeaderStyle,
};

type ThemeKey = keyof typeof THEME_DEFAULTS;
const THEME_KEYS = Object.keys(THEME_DEFAULTS) as ThemeKey[];

export const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

/** `store.brand` llega como id; por si algún endpoint la trae poblada, se saca el id. */
const brandId = (brand: unknown): string => {
  if (!brand) return '';
  if (typeof brand === 'object') return String((brand as { _id?: unknown })._id ?? '');
  return String(brand);
};

export const buildBrandValues = (store: Pick<Store, 'mmsTheme' | 'brand'>): BrandFormValues => {
  const theme = (store.mmsTheme ?? {}) as Partial<Record<ThemeKey | 'logoUrl', string>>;
  const themed = Object.fromEntries(
    THEME_KEYS.map((key) => [key, theme[key] ?? THEME_DEFAULTS[key]])
  ) as typeof THEME_DEFAULTS;
  return {
    ...themed,
    brand: brandId(store.brand),
    logo: { url: theme.logoUrl || '', file: null },
  };
};

export interface BrandChanges {
  theme: NonNullable<UpdateStoreBody['mmsTheme']>;
  /** `null` desasocia la marca; ausente = no se toca. */
  brand?: string | null;
}

/**
 * Lo que cambió respecto de la tienda, y nada más. Función pura.
 * `logoUrl` es la URL definitiva del logo (ya subido), '' si se quitó.
 * Mandar sólo lo distinto es lo que evita pisar los colores que otra persona
 * (o el vendor) guardó mientras esta pantalla estaba abierta.
 */
export const buildBrandChanges = (
  store: Pick<Store, 'mmsTheme' | 'brand'>,
  values: BrandFormValues,
  logoUrl: string
): BrandChanges => {
  const base = buildBrandValues(store);
  const theme: Record<string, string> = {};
  THEME_KEYS.forEach((key) => {
    if (base[key] !== values[key]) theme[key] = values[key];
  });
  if (base.logo.url !== logoUrl) theme.logoUrl = logoUrl;

  const changes: BrandChanges = { theme: theme as BrandChanges['theme'] };
  if (base.brand !== values.brand) changes.brand = values.brand || null;
  return changes;
};

export const hasBrandChanges = (changes: BrandChanges) =>
  Object.keys(changes.theme).length > 0 || changes.brand !== undefined;

const hexColor = z.string().regex(HEX_COLOR, 'Usa un color hex completo, como #DC1F26.');

/** Un color a medias ("#1") rompía el gradiente del cliente: no se guarda. */
export const brandSchema = z
  .object({
    primaryColor: hexColor,
    primaryDark: hexColor,
    accentColor: hexColor,
    textOnPrimary: hexColor,
    footerBg: hexColor,
  })
  .passthrough();
