/**
 * El sorteo visto por el formulario: valores, tipos de sorteo, pasos, validación y la
 * traducción de ida y vuelta con el servidor. Sin React: se prueba solo.
 */
import type { Sweepstakes } from '@/services/sweepstakes.service';
import { z } from 'zod';

/**
 * Qué hace la tablet al registrar un número.
 * '' = flujo normal · 'generic' = registro de promociones ·
 * 'event' = pregunta dueño/empleado ANTES de registrar ·
 * 'nsa' = pregunta dueño/gerente o vendedor/marca DESPUÉS de registrar ·
 * 'ceo' = sólo guarda el número en la tienda del evento, sin mensaje ni ticket.
 */
export type SweepstakeOptinType = '' | 'generic' | 'event' | 'nsa' | 'ceo';

export const OPTIN_TYPES: { value: SweepstakeOptinType; label: string; hint: string }[] = [
  {
    value: '',
    label: 'Sorteo de tienda',
    hint: 'El de siempre: el cliente deja su número en la tienda y ya participa.',
  },
  {
    value: 'generic',
    label: 'Sólo promociones',
    hint: 'El cliente deja su número para recibir ofertas. Normalmente no imprime ticket.',
  },
  {
    value: 'event',
    label: 'Evento: dueño o empleado',
    hint: 'Antes de registrar, la tablet pregunta si es dueño o empleado.',
  },
  {
    value: 'nsa',
    label: 'Feria NSA',
    hint: 'Después de registrar, pregunta si es dueño o gerente, o vendedor o marca.',
  },
  {
    value: 'ceo',
    label: 'Evento de directores',
    hint: 'Sólo guarda el número. No manda mensaje y no necesita premio.',
  },
];

/** Corren en un evento, no en una tienda que ya existe. */
const EVENT_TYPES: string[] = ['event', 'nsa', 'ceo'];
/** Los que de entrada no imprimen ticket. */
const NO_TICKET_TYPES: string[] = ['generic', 'ceo'];

export const isEventType = (type?: string) => EVENT_TYPES.includes(type || '');
export const printsByDefault = (type?: string) => !NO_TICKET_TYPES.includes(type || '');

/**
 * Ticket que imprime la tablet si el sorteo no trae uno propio. Mismo texto que el de
 * tablets-sweepstouch (libs/utils/rawBt.ts): si se cambia uno, cambiar el otro.
 */
export const DEFAULT_TICKET_TEMPLATE = [
  '==============================',
  '{store}',
  '==============================',
  'PHONE : {phone}',
  'COUPON: {coupon}',
  'DATE  : {date}',
  'TIME  : {time}',
  '==============================',
  '{sweepstake}',
  '==============================',
  'GOOD LUCK',
].join('\n');

export const DEFAULT_MESSAGE =
  'Thank you for participating in the #StoreName!. Your participation code is: #Codigo';
export const DEFAULT_MAIN_COLOR = '#D4AF37';
export const DEFAULT_SECONDARY_COLOR = '#C1121F';

export type SweepstakeFormValues = {
  name: string;
  description: string;
  startDate: string | null;
  endDate: string | null;
  /** '' mientras se borra para escribir otro. */
  winnersCount: number | '';
  /** La dirección de la imagen guardada, o el archivo recién elegido (se sube al guardar). */
  image?: string | File;
  hasQr: boolean;
  printTicket?: boolean;
  ticketCopies?: number;
  /** Vacío = DEFAULT_TICKET_TEMPLATE. */
  ticketTemplate?: string;
  /** Veces que un número puede participar. 0 = sin límite. */
  maxEntries?: number;
  /** Minutos de espera entre participaciones. '' = lo de siempre (QR 24 h, tablet 30 min). */
  reentryMinutes?: number | '' | null;
  optinType?: string;
  /** Sólo al crear: la tienda nueva del evento, donde caen los números. */
  eventStore?: { create: boolean; name: string; address: string; zipCode: string };
  rules?: string;
  participationMessage: string;
  sweeptakeDescription?: string;
  prizeIds: string[];
  bannerDesktop?: string;
  bannerMobile?: string;
  kioskBannerLandscape?: string;
  kioskBannerPortrait?: string;
  mainColor?: string;
  secondaryColor?: string;
};

export const EMPTY_FORM: SweepstakeFormValues = {
  name: '',
  description: '',
  startDate: null,
  endDate: null,
  winnersCount: 1,
  image: '',
  hasQr: false,
  printTicket: true,
  ticketCopies: 1,
  ticketTemplate: '',
  maxEntries: 0,
  reentryMinutes: '',
  optinType: '',
  eventStore: { create: false, name: '', address: '', zipCode: '' },
  rules: '',
  participationMessage: DEFAULT_MESSAGE,
  sweeptakeDescription: '',
  prizeIds: [],
  bannerDesktop: '',
  bannerMobile: '',
  kioskBannerLandscape: '',
  kioskBannerPortrait: '',
  mainColor: DEFAULT_MAIN_COLOR,
  secondaryColor: DEFAULT_SECONDARY_COLOR,
};

/* ─── Pasos ───────────────────────────────────────────────────────────────── */

export type StepKey = 'data' | 'prizes' | 'entry' | 'images';

/** `fields`: lo que se valida al avanzar, y a qué paso volver si algo falta al guardar. */
export const STEPS: {
  key: StepKey;
  label: string;
  title: string;
  hint: string;
  fields: (keyof SweepstakeFormValues)[];
}[] = [
  {
    key: 'data',
    label: 'Lo básico',
    title: '¿Qué sorteo es y cuándo corre?',
    hint: 'El nombre, las fechas y el tipo de registro.',
    fields: ['name', 'startDate', 'endDate', 'winnersCount'],
  },
  {
    key: 'prizes',
    label: 'Premios',
    title: '¿Qué se gana?',
    hint: 'Elige premios que ya existen o crea uno nuevo.',
    fields: ['prizeIds'],
  },
  {
    key: 'entry',
    label: 'Participación',
    title: '¿Cómo participa el cliente?',
    hint: 'Cuántas veces puede entrar, qué ticket recibe y qué mensaje le llega.',
    fields: ['participationMessage'],
  },
  {
    key: 'images',
    label: 'Imágenes',
    title: '¿Cómo se ve?',
    hint: 'La imagen del mensaje, los colores, los banners y las reglas.',
    fields: [],
  },
];

/* ─── Validación ──────────────────────────────────────────────────────────── */

export const hasStoreToken = (message?: string) => !!message?.includes('#StoreName');
export const hasCodeToken = (message?: string) => !!message?.includes('#Codigo');

// Todo se revisa en superRefine: con un tipo equivocado (una fecha en null) zod corta
// antes de llegar ahí y sólo saldría un error a la vez.
export const formSchema = z.any().superRefine((values: SweepstakeFormValues, ctx) => {
  const issue = (path: string, message: string) =>
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: [path], message });

  if (!values.name?.trim()) issue('name', 'Escribe el nombre del sorteo');
  if (!values.startDate) issue('startDate', 'Elige cuándo empieza');
  if (!values.endDate) issue('endDate', 'Elige cuándo termina');
  if (values.startDate && values.endDate && new Date(values.endDate) < new Date(values.startDate))
    issue('endDate', 'Tiene que terminar después de empezar');
  if (!(Number(values.winnersCount) >= 1)) issue('winnersCount', 'Tiene que haber al menos 1 ganador');
  if (values.optinType !== 'ceo' && !values.prizeIds?.length)
    issue('prizeIds', 'Elige al menos un premio');
  if (
    !isEventType(values.optinType) &&
    !(hasStoreToken(values.participationMessage) && hasCodeToken(values.participationMessage))
  )
    issue('participationMessage', 'Faltan datos: usa los botones para agregar la tienda y el código');
});

/* ─── Ida y vuelta con el servidor ────────────────────────────────────────── */

/** Lo que se manda. `imageUrl` ya viene subida; `prizeIds` lo traduce a `prize` quien guarda. */
export function toPayload(values: SweepstakeFormValues, imageUrl: string) {
  return {
    ...values,
    winnersCount: Number(values.winnersCount),
    image: imageUrl,
    startDate: values.startDate ? new Date(values.startDate).toISOString() : null,
    endDate: values.endDate ? new Date(values.endDate).toISOString() : null,
    // null en el servidor = la espera de siempre.
    reentryMinutes: values.reentryMinutes === '' ? null : values.reentryMinutes,
  };
}

export type SweepstakePayload = ReturnType<typeof toPayload>;

/** El sorteo guardado, listo para editar. `prize` puede venir con los premios o sólo sus ids. */
export function toFormValues(sweepstake: Sweepstakes): SweepstakeFormValues {
  const s = sweepstake as Sweepstakes & Partial<SweepstakeFormValues>;
  return {
    ...EMPTY_FORM,
    name: s.name || '',
    description: s.description || '',
    startDate: s.startDate || null,
    endDate: s.endDate || null,
    winnersCount: s.winnersCount || 1,
    image: s.image || '',
    hasQr: !!s.hasQr,
    // Sin printTicket guardado = lo de siempre: imprime salvo el de promociones.
    printTicket: s.printTicket ?? s.optinType !== 'generic',
    ticketCopies: s.ticketCopies || 1,
    ticketTemplate: s.ticketTemplate || '',
    maxEntries: s.maxEntries || 0,
    reentryMinutes: s.reentryMinutes ?? '',
    optinType: s.optinType || '',
    rules: s.rules || '',
    participationMessage: s.participationMessage || '',
    // El servidor no la devuelve: vacía aquí la borraría al guardar; sin definir, no se manda.
    sweeptakeDescription: s.sweeptakeDescription,
    prizeIds: ((s.prize || []) as any[])
      .map((p) => (typeof p === 'string' ? p : p?._id || p?.id))
      .filter(Boolean),
    bannerDesktop: s.bannerDesktop || '',
    bannerMobile: s.bannerMobile || '',
    kioskBannerLandscape: s.kioskBannerLandscape || '',
    kioskBannerPortrait: s.kioskBannerPortrait || '',
    // Sin color guardado no se manda ninguno: el servidor conserva el suyo.
    mainColor: s.mainColor || undefined,
    secondaryColor: s.secondaryColor || undefined,
  };
}
