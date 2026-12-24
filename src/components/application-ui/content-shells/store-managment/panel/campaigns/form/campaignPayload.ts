/**
 * Lógica pura del formulario de campaña (sin React): tipo, tarifa y lo que viaja en
 * `rcsOptions`. Prueba: campaignPayload.test.mjs.
 */
/** Destinatario puntual: un cliente de la búsqueda o un teléfono escrito a mano. */
export type RecipientOption =
  | string
  | { _id?: string; phoneNumber?: string; firstName?: string; lastName?: string; email?: string };

export const MAX_CONTENT = 2047;
/** Tarifa estimada por mensaje. El costo real lo calcula el backend con la tarifa de la tienda. */
export const SMS_RATE = 0.04;
export const MMS_RATE = 0.06;

/** A quién sale: toda la base activa o sólo los destinatarios elegidos. */
export type AudienceMode = 'all' | 'some';

const rawPhoneOf = (r: RecipientOption) =>
  String(typeof r === 'string' ? r : r?.phoneNumber || '');
const isCompletePhone = (raw: string) => raw.replace(/\D/g, '').length >= 10;

/** Teléfonos válidos (10+ dígitos) y sin repetir de los destinatarios elegidos. */
export const recipientPhonesOf = (list: RecipientOption[] = []) =>
  Array.from(
    new Set(list.map((r) => rawPhoneOf(r).replace(/[^\d+]/g, '')).filter(isCompletePhone))
  );

/** Lo elegido que NO es un teléfono completo: se ve como chip pero no recibiría nada. */
export const incompleteRecipientsOf = (list: RecipientOption[] = []) =>
  list.map((r) => rawPhoneOf(r).trim()).filter((raw) => !isCompletePhone(raw));

export const NO_RECIPIENTS_ERROR =
  'Agrega al menos un número completo (10 dígitos) o elige "Toda la base activa".';

/**
 * Por qué no se puede enviar a "Sólo algunos números", o `null` si está bien. Sin esto un
 * número corto o escrito sin Enter dejaba la lista vacía y la campaña salía a TODA la base.
 * `pendingInput`: lo que quedó escrito en el buscador sin agregar.
 */
export function recipientsProblem(
  mode: AudienceMode,
  list: RecipientOption[] = [],
  pendingInput = ''
): string | null {
  if (mode !== 'some') return null;
  const incomplete = incompleteRecipientsOf(list);
  if (incomplete.length) {
    return `Número incompleto: ${incomplete
      .map((n) => n || '(vacío)')
      .join(', ')}. Corrígelo o quítalo: deben ser 10 dígitos.`;
  }
  if (pendingInput.replace(/\D/g, '').length >= 7) {
    return 'Presiona Enter para agregar el número que escribiste, o bórralo.';
  }
  return recipientPhonesOf(list).length ? null : NO_RECIPIENTS_ERROR;
}

/** MIXED si el RCS está prendido; si no, el tipo guardado (al editar) o MMS/SMS según el arte. */
export const campaignTypeOf = (isMixed: boolean, hasNewImage: boolean, savedType?: string) =>
  isMixed
    ? 'MIXED'
    : (savedType && savedType !== 'MIXED' ? savedType : '') || (hasNewImage ? 'MMS' : 'SMS');

/** Mensajes SMS que ocupa el texto. ponytail: cuenta GSM-7 (160/153); con emojis el corte real es 70/67. */
export const smsSegments = (length: number) => (length <= 160 ? 1 : Math.ceil(length / 153));

/**
 * `rcsOptions` del payload, o `undefined` si no hay que mandarlo (SMS/MMS a toda la base:
 * el payload queda idéntico al de siempre).
 * - SMS/MMS: sólo la lista de destinatarios; al editar, volver a toda la base la borra (`{}`).
 * - mixed: RCS personalizado (+ destinatarios) conservando el `mixedRatio` guardado.
 */
export function buildRcsOptions({
  isMixed,
  phones,
  audienceMode = phones.length ? 'some' : 'all',
  mixedTemplate,
  saved,
}: {
  isMixed: boolean;
  phones: string[];
  /** "some" sin teléfonos NUNCA cae a toda la base: se rechaza. */
  audienceMode?: AudienceMode;
  /** contentTemplate del RCS personalizado (mixedTemplateFromCustom). */
  mixedTemplate?: Record<string, unknown>;
  /** rcsOptions de la campaña que se edita. */
  saved?: { mixedRatio?: number; contentTemplate?: { recipients?: unknown[] } };
}): Record<string, unknown> | undefined {
  if (audienceMode === 'some' && !phones.length) throw new Error(NO_RECIPIENTS_ERROR);
  if (!isMixed) {
    if (phones.length) return { contentTemplate: { type: 'MIXED', recipients: phones } };
    return saved?.contentTemplate?.recipients?.length ? {} : undefined;
  }
  const contentTemplate = phones.length
    ? { type: 'MIXED', ...(mixedTemplate || {}), recipients: phones }
    : mixedTemplate;
  return {
    ...(saved?.mixedRatio ? { mixedRatio: saved.mixedRatio } : {}),
    ...(contentTemplate ? { contentTemplate } : {}),
  };
}
