// Formatos, etiquetas y colores compartidos del Tablero del CEO.
import type { CeoChannel, CeoScreen } from '@/services/ceo.service';

/** Importes en USD con dos decimales; costos unitarios con cuatro (regla 3 del documento). */
export const usd = (n: number | null | undefined) =>
  n == null
    ? '—'
    : n.toLocaleString('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
export const usd0 = (n: number | null | undefined) =>
  n == null
    ? '—'
    : n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
export const unitUsd = (n: number | null | undefined) => (n == null ? '—' : `$${n.toFixed(4)}`);
export const num = (n: number | null | undefined) =>
  n == null ? '—' : Math.round(n).toLocaleString('es');
export const pct = (n: number | null | undefined, digits = 1) =>
  n == null ? '—' : `${(n * 100).toFixed(digits)}%`;
/** Cambio con signo: "+2.5%". */
export const delta = (n: number | null | undefined) =>
  n == null ? null : `${n > 0 ? '+' : ''}${(n * 100).toFixed(1)}%`;

/** Cambio en puntos porcentuales: "+1.2 pts". */
export const points = (n: number | null | undefined) =>
  n == null ? null : `${n > 0 ? '+' : ''}${(n * 100).toFixed(1)} pts`;

/** ("2026-12-01", "2026-12-08") → "1–8 dic"; cruza de mes → "30 nov–1 dic"; un día → "8 dic". */
export function dayRange({ from, to }: { from: string; to: string }) {
  const d = (ymd: string) => new Date(`${ymd}T12:00:00Z`);
  const short = (ymd: string) =>
    d(ymd).toLocaleDateString('es', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  if (from === to) return short(from);
  if (from.slice(0, 7) === to.slice(0, 7)) return `${d(from).getUTCDate()}–${short(to)}`;
  return `${short(from)}–${short(to)}`;
}

/** "2026-11" → "nov 26" / "noviembre de 2026" */
const monthDate = (m: string) => new Date(`${m}-15T12:00:00Z`);
export const monthShort = (m: string) =>
  monthDate(m).toLocaleDateString('es', { month: 'short', year: '2-digit', timeZone: 'UTC' });
export const monthLong = (m: string) =>
  monthDate(m).toLocaleDateString('es', { month: 'long', year: 'numeric', timeZone: 'UTC' });
export const dateTime = (iso: string) =>
  new Date(iso).toLocaleString('es', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
export const dayOf = (iso: string) =>
  new Date(iso).toLocaleDateString('es', { day: 'numeric', month: 'short' });

/** Meses de `from` a `to` (AAAA-MM), del más nuevo al más viejo: para el selector. */
export function monthOptions(from: string, to: string) {
  const out: string[] = [];
  let [y, m] = to.split('-').map(Number);
  for (let i = 0; i < 36; i++) {
    const key = `${y}-${String(m).padStart(2, '0')}`;
    if (key < from) break;
    out.push(key);
    if (--m < 1) {
      m = 12;
      y--;
    }
  }
  return out;
}
export const FIRST_MONTH = '2026-01';
export const currentMonth = () =>
  new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' }).slice(0, 7);

export const SCREEN_LABEL: Record<CeoScreen, string> = {
  summary: 'Resumen',
  decisions: 'Decisiones',
  stores: 'Supermercados',
  costs: 'Costos y margen',
  audience: 'Audiencia',
  rcs: 'RCS y campañas',
  alerts: 'Alertas',
};

export const PLAN_LABEL: Record<string, string> = {
  elite: 'Elite',
  basic: 'Basic',
  free: 'Free',
  'sin plan': 'Sin plan',
};

/**
 * Colores por canal (identidad): orden fijo de la paleta categórica, validado para daltonismo en
 * claro y oscuro. En claro varios tienen poco contraste con el fondo: siempre van con leyenda y
 * con la tabla del mismo dato al lado.
 */
export const CHANNEL_ORDER: CeoChannel[] = [
  'MMS',
  'SMS',
  'RCS',
  'RCS_TEXT',
  'RCS_MEDIA',
  'FIXED',
  'OTHER',
];
export const CHANNEL_COLOR: Record<'light' | 'dark', Record<CeoChannel, string>> = {
  light: {
    MMS: '#257de0',
    SMS: '#f47230',
    RCS: '#6a4ce2',
    RCS_TEXT: '#00b894',
    RCS_MEDIA: '#f2a600',
    FIXED: '#ee7fac',
    OTHER: '#9c9c9c',
  },
  dark: {
    MMS: '#338ced',
    SMS: '#e76624',
    RCS: '#9887ef',
    RCS_TEXT: '#00a888',
    RCS_MEDIA: '#d28e05',
    FIXED: '#e24d8b',
    OTHER: '#777777',
  },
};
/** Gris neutro: factura cargada sólo con el total (sin detalle por canal). */
export const UNDETAILED_COLOR = { light: '#9c9c9c', dark: '#777777' };
