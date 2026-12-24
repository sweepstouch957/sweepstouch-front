import type { RecaptureNeighbor, RecaptureRow } from '@/services/recapture.service';
import { z } from 'zod';

type SourceStore = RecaptureRow['store'];

// A mano y no con `z.infer`: sin `strict` zod infiere todos los campos como opcionales.
export type CampaignFormValues = {
  title: string;
  content: string;
  /** Valor de un <input type="datetime-local">, en hora local. */
  when: string;
};

/** El envío tiene que quedar al menos a dos minutos: menos no alcanza a agendarse. */
const isFarEnough = (when: string) => new Date(when).getTime() > Date.now() + 2 * 60_000;

export const campaignSchema = z.object({
  title: z.string().refine((title) => Boolean(title.trim()), 'Ponle un nombre a la campaña'),
  content: z
    .string()
    .refine((content) => content.trim().length >= 10, 'Escribe el mensaje (al menos 10 letras)'),
  when: z
    .string()
    .refine(isFarEnough, 'Tiene que ser más adelante: al menos unos minutos desde ahora.'),
});

/** Valor para <input type="datetime-local"> en hora local. */
export function localInput(date: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export function campaignDefaults(
  source: SourceStore,
  target: RecaptureNeighbor,
  now = new Date()
): CampaignFormValues {
  return {
    title: `Recaptura: ${source.name} → ${target.name}`,
    content: '',
    when: localInput(new Date(now.getTime() + 15 * 60_000)),
  };
}

const withoutProtocol = (url: string) => url.replace(/^https?:\/\//, '');

/**
 * El mensaje sugerido, con el link corto de la tienda activa; si no hay, el largo. El
 * texto es el de siempre (sin acentos y con el aviso de baja en inglés): no se toca.
 */
export function suggestedMessage(sourceName: string, target: RecaptureNeighbor, shortUrl?: string) {
  const url = shortUrl ? withoutProtocol(shortUrl) : `links.sweepstouch.com/?slug=${target.slug}`;
  const address = target.address ? ` (${target.address})` : '';
  return `${sourceName} ya no envia ofertas. Recibe las de ${target.name}${address}, cerca de ti: ${url}\nReply STOP to cancel`;
}

/** En cuántos mensajes de texto se parte un mensaje de este largo. */
export const textMessageParts = (length: number) => Math.max(1, Math.ceil(length / 153));

/** "jueves, 24 de diciembre, 2:30 p. m.". */
export const friendlyDateTime = (date: Date) =>
  date.toLocaleString('es', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });

/**
 * Lo que se le manda al servidor para agendar. La campaña queda a nombre de la tienda
 * inactiva (de ahí sale la audiencia) y `recaptureTargetStore` deja fuera a quien ya
 * está en la tienda activa. Con imagen sale como mensaje con imagen.
 */
export function buildRecaptureCampaign(
  values: CampaignFormValues,
  targetId: string,
  art: { url: string; public_id: string } | null
) {
  return {
    title: values.title.trim(),
    description: 'Recaptura de números de tienda inactiva',
    content: values.content,
    startDate: new Date(values.when).toISOString(),
    platform: 'infobip',
    recaptureTargetStore: targetId,
    ...(art ? { image: art.url, imagePublicId: art.public_id } : {}),
  };
}
