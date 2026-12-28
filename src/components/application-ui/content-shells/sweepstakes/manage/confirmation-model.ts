/** Reglas del mensaje de confirmación. Sin React: se prueba solo. */
import type { ConfirmationRcs } from '@/services/sweepstakes.service';
import { z } from 'zod';

export const EMPTY_MESSAGE: ConfirmationRcs = {
  enabled: false,
  imageUrl: '',
  title: '',
  text: '',
  buttonText: '',
  buttonAction: 'success',
  buttonUrl: '',
};

/** Los mismos topes que aplica el servidor al enviar. */
export const LIMITS = { title: 200, text: 2000, buttonText: 25 } as const;

/** Lo que el servidor pone si el título o el botón quedan vacíos. */
export const FALLBACK_TITLE = '¡Ya estás participando!';
export const FALLBACK_BUTTON = 'Claim';

/** Datos que cambian con cada persona: se insertan con un botón y el servidor los reemplaza. */
export interface PersonalToken {
  tag: string;
  label: string;
  sample: string;
}

export const REFERRAL_TOKEN: PersonalToken = {
  tag: '{referralCode}',
  label: 'Código de invitación',
  sample: 'K7P2QX',
};

export const TOKENS: PersonalToken[] = [
  { tag: '{name}', label: 'Nombre', sample: 'Ana' },
  { tag: '{code}', label: 'Código', sample: 'SWP-482913' },
  REFERRAL_TOKEN,
];

/** El texto como lo leería Ana. */
export const fillSample = (text = '') =>
  TOKENS.reduce((filled, { tag, sample }) => filled.split(tag).join(sample), text);

export const BUTTON_ACTIONS = [
  {
    value: 'success',
    label: 'A su página con el código',
    hint: 'Recomendado. Abre «¡Ya estás dentro!» con su código y su QR; así los recupera si cerró la página.',
  },
  { value: 'url', label: 'A otra página', hint: 'Tú escribes el enlace.' },
] as const;

const isLink = (url?: string) => /^https?:\/\/\S+/i.test(url || '');

// Apagado se guarda tal como esté: no sale ningún mensaje.
export const messageSchema = z.any().superRefine((values: ConfirmationRcs, ctx) => {
  if (!values.enabled) return;
  const issue = (path: keyof ConfirmationRcs, message: string) =>
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: [path], message });

  if (!values.text?.trim() && !values.imageUrl) issue('text', 'Escribe el mensaje o sube una imagen');
  if (values.buttonAction === 'url' && !isLink(values.buttonUrl))
    issue('buttonUrl', 'Escribe el enlace completo, empezando con https://');
});
