/**
 * Estado del RCS del piloto mixto: personalización, miniatura de la card, catálogo para la
 * vista previa y "enviarme una prueba". El formulario sólo lo compone.
 */
import { useAuth } from '@/hooks/use-auth';
import { campaignClient } from '@/services/campaing.service';
import { circularService } from '@/services/circular.service';
import { uploadCampaignImage } from '@/services/upload.service';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useState, type ChangeEvent } from 'react';
import { useWatch, type UseFormReturn } from 'react-hook-form';
import toast from 'react-hot-toast';
import {
  mixedCustomFromTemplate,
  mixedTemplateFromCustom,
  type MixedRcsCustom,
} from '../MixedRcsEditor';
import type { CampaignFormInputs } from './types';

export function useMixedRcs({
  form: { control, setValue, getValues },
  storeId,
  storeSlug,
  savedTemplate,
  savedImage,
  uploadedArtUrl,
}: {
  form: UseFormReturn<CampaignFormInputs>;
  storeId?: string;
  storeSlug?: string;
  /** rcsOptions.contentTemplate de la campaña que se edita. */
  savedTemplate?: unknown;
  /** Arte ya guardado (al editar). */
  savedImage?: string;
  /** Arte recién subido y comprimido: la prueba lo reutiliza en vez de subirlo otra vez. */
  uploadedArtUrl?: string;
}) {
  const [custom, setCustom] = useState<MixedRcsCustom>(() =>
    mixedCustomFromTemplate(savedTemplate)
  );
  const [channel, image, rcsImage] = useWatch({ control, name: ['channel', 'image', 'rcsImage'] });
  const active = channel === 'mixed';
  const artFile: unknown = (image as any)?.[0];

  // Catálogo visible: sólo con el piloto prendido (cards de productos y aviso "sin lista").
  const catalog = useQuery({
    queryKey: ['campaign-form-catalog', storeSlug],
    queryFn: () => circularService.getStoreCatalog(storeSlug as string),
    enabled: !!storeSlug && active,
    staleTime: 60_000,
  });

  // Imagen de la card: miniatura propia > arte recién elegido > arte guardado. El object URL
  // se revoca al cambiar de imagen o desmontar (si no, queda vivo hasta recargar la página).
  const [previewImage, setPreviewImage] = useState('');
  useEffect(() => {
    if (active && rcsImage) {
      setPreviewImage(rcsImage);
      return undefined;
    }
    if (active && artFile instanceof File) {
      const url = URL.createObjectURL(artFile);
      setPreviewImage(url);
      return () => URL.revokeObjectURL(url);
    }
    setPreviewImage(
      (typeof artFile === 'string' && artFile) || (artFile as any)?.url || savedImage || ''
    );
    return undefined;
  }, [active, artFile, rcsImage, savedImage]);

  const [uploading, setUploading] = useState(false);
  const pickImage = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const { url, public_id } = await uploadCampaignImage(file, 'campaign-rcs-cards');
      setValue('rcsImage', url, { shouldDirty: true });
      setValue('rcsImagePublicId', public_id, { shouldDirty: true });
    } catch {
      toast.error('No se pudo subir la miniatura RCS');
    } finally {
      setUploading(false);
    }
  };
  const clearImage = () => {
    setValue('rcsImage', null, { shouldDirty: true });
    setValue('rcsImagePublicId', null, { shouldDirty: true });
  };

  // "Enviarme una prueba": sale el RCS real (mismo código que la campaña) al celular del
  // usuario logueado (o al que escriba). Imagen: la ya comprimida; si eligió una y todavía
  // no subió, se sube acá.
  const { user } = useAuth();
  const sendTest = async (phone: string) => {
    if (!storeId) throw new Error('Guarda la tienda antes de probar');
    let imageUrl: string = rcsImage || uploadedArtUrl || previewImage || '';
    if (!rcsImage && artFile instanceof File && !uploadedArtUrl) {
      imageUrl = (await uploadCampaignImage(artFile)).url;
    }
    if (imageUrl.startsWith('blob:')) imageUrl = '';
    await campaignClient.sendMixedRcsTest({
      storeId,
      phone,
      text: getValues('content') || '',
      image: imageUrl || undefined,
      custom: mixedTemplateFromCustom(custom) || { type: 'MIXED' },
      firstName: user?.firstName || '',
    });
  };

  return {
    active,
    custom,
    setCustom,
    rcsImage: rcsImage || null,
    previewImage,
    uploading,
    pickImage,
    clearImage,
    products: catalog.data?.items ?? [],
    productsLoaded: catalog.isSuccess,
    testPhone: String(user?.phone || user?.phoneNumber || ''),
    sendTest,
  };
}

export type MixedRcsState = ReturnType<typeof useMixedRcs>;
