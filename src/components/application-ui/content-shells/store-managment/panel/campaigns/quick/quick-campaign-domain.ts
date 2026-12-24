/**
 * Lógica pura de la campaña rápida (sin React): fechas del texto, título, validación y payload.
 * Prueba: quick-campaign-domain.test.mjs.
 */
import type { Campaing } from '@/models/campaing';
import type { CampaignArtUpload } from '@/services/upload.service';
import { z } from 'zod';

/** Lo que se reutiliza de la última campaña de la tienda. */
export type QuickSource = Partial<Campaing> & {
  imagePublicId?: string | null;
  productList?: string;
};

/** Campos del diálogo. Las fechas pueden quedar vacías mientras se editan. */
export interface QuickCampaignValues {
  startDate: Date | null;
  endDate: Date | null;
  yearOn: boolean;
  year: number;
  /** Arte nuevo; sin él se reutiliza el de la última campaña. */
  image: File | null;
}

export const MIN_YEAR = 2020;
export const MAX_YEAR = 2099;
/** Margen para "ya pasó", el mismo del formulario de campaña. */
const PAST_TOLERANCE_MS = 60_000;

/** Rango de fechas del texto: "12/5–12/11", "12/5-12/11" o con espacios, "12/5 - 12/11". */
const DATE_RANGE = /(\d{1,2}\/\d{1,2})(\s*)[\u2013\u2014-](\s*)(\d{1,2}\/\d{1,2})/;
const YEAR = /(?<=\b)20\d{2}(?=\b)/g;
const QUICK_SUFFIX = /(\s*\(Quick\))+\s*$/i;

export const fmtMD = (d?: Date | null) => (d ? `${d.getMonth() + 1}/${d.getDate()}` : '');

export const rangeLabel = (start?: Date | null, end?: Date | null, year?: number | null) =>
  `${fmtMD(start)}\u2013${fmtMD(end)}${year ? `, ${year}` : ''}`;

/** ¿El texto trae un rango que se pueda cambiar? Sin él las fechas nuevas no entran al mensaje. */
export const hasDateRange = (content: string) => DATE_RANGE.test(content || '');

/** Cambia el rango de fechas del texto (respeta los espacios que tuviera) y, si se pide, el año. */
export function replaceDates(
  content: string,
  start: Date | null,
  end: Date | null,
  year: number | null
): string {
  if (!content) return '';
  let r = content;
  if (start && end) {
    r = r.replace(
      new RegExp(DATE_RANGE.source, 'g'),
      (_match, _from, before: string, after: string) =>
        `${fmtMD(start)}${before}\u2013${after}${fmtMD(end)}`
    );
  }
  if (year) r = r.replace(YEAR, String(year));
  return r;
}

/** Título de la copia: un solo "(Quick)", aunque la última ya fuera una campaña rápida. */
export const quickTitle = (lastTitle: string | undefined, start: Date | null, end: Date | null) =>
  lastTitle
    ? `${lastTitle.replace(QUICK_SUFFIX, '')} (Quick)`.trim()
    : `Campaña ${fmtMD(start)}\u2013${fmtMD(end)}`;

const dayOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
const dateField = (message: string) => z.date({ errorMap: () => ({ message }) });

export const quickCampaignSchema = z
  .object({
    startDate: dateField('Elige la fecha y hora de envío').refine(
      (d) => d.getTime() > Date.now() - PAST_TOLERANCE_MS,
      'Esa hora ya pasó: elige una hora futura'
    ),
    endDate: dateField('Elige hasta qué día vale la oferta'),
    yearOn: z.boolean(),
    year: z.number().int().min(MIN_YEAR).max(MAX_YEAR),
    image: z.custom<File | null>(),
  })
  .refine((v) => dayOf(v.endDate) >= dayOf(v.startDate), {
    path: ['endDate'],
    message: 'El fin no puede ser antes del día de inicio',
  });

/** Mañana (u hoy) a las 9:00 para el envío, y validez hasta mañana. */
export function quickDefaults(now = new Date()): QuickCampaignValues {
  const start = new Date(now);
  start.setHours(9, 0, 0, 0);
  // Las 9:00 de hoy ya pasaron → saldría de inmediato: se propone mañana.
  if (start.getTime() < now.getTime()) start.setDate(start.getDate() + 1);
  const end = new Date(now);
  end.setDate(end.getDate() + 1);
  return { startDate: start, endDate: end, yearOn: false, year: now.getFullYear(), image: null };
}

/** Texto que sale: el de la última campaña con las fechas (y el año) nuevos. */
export const quickContent = (last: QuickSource | null | undefined, v: QuickCampaignValues) =>
  replaceDates(last?.content ?? '', v.startDate, v.endDate, v.yearOn ? v.year : null);

/**
 * Lo que la campaña rápida NO copia de la última, para decirlo antes de crear en vez de
 * degradarla en silencio.
 */
export function quickSourceNotes(last: QuickSource | null | undefined): string[] {
  if (!last) return [];
  const notes: string[] = [];
  const testRecipients = last.rcsOptions?.contentTemplate?.recipients;
  if (last.channel === 'rcs' || last.type === 'RCS') {
    notes.push(
      'La última campaña fue RCS: el texto que se reutiliza es su SMS de respaldo. Revísalo antes de crear.'
    );
  }
  if (last.channel === 'mixed' || last.type === 'MIXED') {
    notes.push(
      'La última campaña era mixta (SMS/MMS + RCS). La rápida sale sólo como SMS/MMS, sin la parte RCS.'
    );
  }
  if (Array.isArray(testRecipients) && testRecipients.length) {
    notes.push(
      `La última campaña salió sólo a ${testRecipients.length} número(s) elegidos. La rápida sale a TODA la base.`
    );
  }
  if (last.status === 'cancelled') notes.push('La última campaña está cancelada.');
  if (String(last.productList || '').trim()) {
    notes.push('La lista de productos en texto de la última campaña no se copia.');
  }
  return notes;
}

/** Payload de `POST /campaigns`: la última campaña con fechas (y arte) nuevos, SMS o MMS. */
export function buildQuickPayload({
  last,
  values,
  art,
  totalAudience,
  provider,
  sourceTn,
}: {
  last: QuickSource | null | undefined;
  values: QuickCampaignValues;
  /** Arte nuevo ya subido; sin él se reutiliza el de la última campaña con su original. */
  art: CampaignArtUpload | null;
  totalAudience: number;
  provider: string;
  sourceTn: string;
}) {
  const image = art ? art.url : (last?.image ?? null);
  return {
    title: quickTitle(last?.title, values.startDate, values.endDate),
    description: last?.description ?? '',
    content: quickContent(last, values),
    type: image ? 'MMS' : 'SMS',
    startDate: values.startDate?.toISOString(),
    image,
    imagePublicId: art ? art.public_id : (last?.imagePublicId ?? null),
    // De acá se leen los productos al agendar.
    sourceImage: art ? art.originalUrl : (last?.sourceImage ?? ''),
    sourceImagePublicId: art ? art.originalPublicId : (last?.sourceImagePublicId ?? ''),
    customAudience: totalAudience,
    platform: provider,
    sourceTn,
  };
}
