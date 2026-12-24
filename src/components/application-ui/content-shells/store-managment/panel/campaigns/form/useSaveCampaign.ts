/** Guardar una campaña (crear o editar): sube el arte, arma el payload y crea su anuncio de tablets. */
import { useInvalidateCampaigns } from '@/hooks/fetching/campaigns/useInvalidateCampaigns';
import {
  campaignTabletAdStore,
  createCampaignTabletAd,
  uploadTabletCampaignCopy,
} from '@/services/campaign-tablet-ad.service';
import { campaignClient } from '@/services/campaing.service';
import { DEFAULT_INFOBIP_SENDER } from '@/services/store.service';
import { uploadCampaignArt, type CampaignArtUpload } from '@/services/upload.service';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';

interface SaveCampaignContext {
  storeId: string;
  provider: string;
  phoneNumber: string;
  totalAudience: number;
  /** Campaña que se edita; sin ella se crea una nueva. */
  initialData?: any;
}

/** ¿La campaña queda con arte? (nuevo, el guardado, o ninguno si se tocó "Quitar"). */
export const hasCampaignArt = (data: any, initialData?: any) =>
  !data?.imageRemoved && Boolean(data?.image?.length || data?.imageUrl || initialData?.image);

/**
 * Lo que viaja al backend. El archivo recién subido GANA sobre el guardado (antes, al editar y
 * cambiar la imagen, la vieja pisaba a la nueva); sin archivo nuevo se conserva lo que había.
 * `imageRemoved`: se tocó "Quitar" → la campaña queda sin arte (SMS), no vuelve el viejo.
 */
function toCampaignPayload(
  data: any,
  uploadedImage: CampaignArtUpload | null,
  { provider, phoneNumber, totalAudience, initialData }: SaveCampaignContext
) {
  const payload = {
    ...data,
    image:
      uploadedImage?.url ||
      (data.imageRemoved ? null : data.imageUrl || initialData?.image || null),
    imagePublicId:
      uploadedImage?.public_id ||
      (data.imageRemoved ? null : data.imagePublicId || initialData?.imagePublicId || null),
    // Arte nuevo liviano → sin original aparte (vacío, para no leer productos del arte viejo).
    sourceImage: uploadedImage
      ? uploadedImage.originalUrl
      : data.imageRemoved
        ? ''
        : initialData?.sourceImage || '',
    sourceImagePublicId: uploadedImage
      ? uploadedImage.originalPublicId
      : data.imageRemoved
        ? ''
        : initialData?.sourceImagePublicId || '',
    // Lista de productos en texto (opcional): manda sobre lo que lea el arte.
    productList: String(data.productList || ''),
    // La miniatura del linktree no se edita en este formulario: se conserva la guardada.
    thumbnailImage: data.thumbnailImage || initialData?.thumbnailImage || null,
    thumbnailPublicId: data.thumbnailPublicId || initialData?.thumbnailPublicId || null,
    customAudience: totalAudience,
    platform: provider || '',
    sourceTn: phoneNumber || DEFAULT_INFOBIP_SENDER,
  };
  // Sólo del formulario: no viajan.
  delete payload.shortCode;
  delete payload.imageRemoved;
  delete payload.uploadedArt;
  return payload;
}

/**
 * Anuncio de tablets con el mismo arte. Va aparte: si falla, la campaña YA está creada y
 * no hay que volver a enviarla. Devuelve `true` si falló.
 */
async function createTabletAd(storeId: string, data: any, payload: any): Promise<boolean> {
  try {
    const adStoreId = await campaignTabletAdStore(storeId);
    if (adStoreId) {
      const imageUrl = await uploadTabletCampaignCopy(data.image[0]);
      await createCampaignTabletAd({
        storeId: adStoreId,
        title: payload.title,
        imageUrl,
        startDate: payload.startDate,
        endDate: payload.endDate,
      });
    }
    return false;
  } catch (error) {
    console.error('Campaign tablet ad failed:', error);
    return true;
  }
}

export function useSaveCampaign(ctx: SaveCampaignContext & { onSaved: () => void }) {
  const { storeId, initialData, onSaved } = ctx;
  const isEditing = !!initialData;
  const invalidateCampaigns = useInvalidateCampaigns();

  return useMutation({
    mutationFn: async (data: any) => {
      const isNewFile =
        data.image?.length > 0 &&
        typeof data.image[0] === 'object' &&
        !(data.image[0].url || data.image[0].startsWith?.('http'));
      // Ya subido y comprimido al elegirlo (resumen en el formulario): se reutiliza. Si esa
      // subida falló, se intenta acá de nuevo. Hasta 100 MB: el MMS lleva la copia < 500 KB
      // y el original queda para leer los productos al agendar.
      const uploadedImage: CampaignArtUpload | null = isNewFile
        ? (data.uploadedArt ?? (await uploadCampaignArt(data.image[0])))
        : null;

      const payload = toCampaignPayload(data, uploadedImage, ctx);
      const response = isEditing
        ? await campaignClient.updateCampaign(initialData._id, payload)
        : await campaignClient.createCampaign(payload, storeId);

      const wantsTabletAd = !isEditing && data.image?.[0] instanceof File && !data.imageRemoved;
      const adFailed = wantsTabletAd ? await createTabletAd(storeId, data, payload) : false;
      return { response, adFailed };
    },
    onSuccess: ({ adFailed }, data) => {
      invalidateCampaigns(storeId);
      toast.success(
        `¡Campaña ${isEditing ? 'actualizada' : 'creada'} con éxito!${
          hasCampaignArt(data, initialData)
            ? ' Los productos del arte se cargan solos a la lista de la tienda; te avisamos en la campana.'
            : ''
        }`,
        { duration: 6000 }
      );
      // Con el anuncio fallido se queda en pantalla el aviso; de ahí se sigue a mano.
      if (!adFailed) onSaved();
    },
    onError: (e: any) => {
      console.error('❌ API error:', e);
      toast.error(
        `Hubo un error al ${isEditing ? 'editar' : 'crear'} la campaña. ${
          e?.response?.data?.error || e?.message || 'Inténtalo de nuevo.'
        }`,
        { duration: 6000 }
      );
    },
  });
}
