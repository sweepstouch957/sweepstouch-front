import type { CampaignArtUpload } from '@/services/upload.service';
import type { AudienceMode, RecipientOption } from './campaignPayload';

/** Valores del formulario de campaña a tienda (crear y editar). */
export interface CampaignFormInputs {
  title: string;
  description: string;
  /** Lista de productos en texto (opcional): formato de la tienda, una línea por dato. */
  productList?: string;
  content: string;
  type: string;
  /** Vacía al crear: la hora de envío se elige siempre a mano (o con un atajo). */
  startDate: Date | null;
  estimatedCost: number;
  image?: string;
  imageUrl?: string;
  imagePublicId?: string;
  /** Miniatura para el linktree (Pre-RCS). Opcional: sin ella se usa `image`. */
  thumbnail?: string;
  thumbnailImage?: string;
  thumbnailPublicId?: string;
  /** Imagen de la card RCS (mixed). Opcional: sin ella la card usa `image` (el flyer). */
  rcsImage?: string | null;
  rcsImagePublicId?: string | null;
  /** Al editar: se quitó el arte guardado (sin esto el contenedor volvía a poner el viejo). */
  imageRemoved?: boolean;
  /** Arte ya subido y comprimido al elegirlo (el contenedor no lo vuelve a subir). */
  uploadedArt?: CampaignArtUpload;
  customAudience?: number;
  linktree?: boolean;
  /** Piloto mixed: SMS/MMS normal + RCS personalizado (oct 2026). */
  channel?: 'sms' | 'mixed';
  /** Sólo para el resumen: la tienda manda sus campañas por el short code 912608. */
  shortCode?: boolean;
  /** Sólo del formulario: toda la base o sólo los destinatarios elegidos. No viaja al backend. */
  audienceMode?: AudienceMode;
  /** Sólo del formulario: destinatarios elegidos. Al enviar viajan en rcsOptions. */
  recipients?: RecipientOption[];
  /** { mixedRatio?, contentTemplate? }: RCS personalizado y/o destinatarios puntuales. */
  rcsOptions?: Record<string, unknown>;
}
