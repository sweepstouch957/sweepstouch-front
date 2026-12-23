'use client';

import { campaignClient } from '@/services/campaing.service';
import {
  campaignTabletAdStore,
  createCampaignTabletAd,
  uploadTabletCampaignCopy,
} from '@/services/campaign-tablet-ad.service';
import { DEFAULT_INFOBIP_SENDER, SHORT_CODE } from '@/services/store.service';
import {
  uploadCampaignArt,
  uploadCampaignImage,
  type CampaignArtUpload,
} from '@/services/upload.service';
import ConfirmDialog from '@/components/base/confirm-dialog';
import { Alert, Button, Snackbar } from '@mui/material';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import CreateCampaignForm, { nyTime } from './create-campaing';

interface CampaignFormContainerProps {
  storeId: string;
  provider: string;
  phoneNumber: string;
  totalAudience: number;
  initialData?: any;
  onCreate: () => void;
}

export default function CampaignFormContainer({
  storeId,
  provider,
  phoneNumber,
  totalAudience,
  initialData,
  onCreate,
}: CampaignFormContainerProps) {
  const [successOpen, setSuccessOpen] = useState(false);
  const [errorOpen, setErrorOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [adWarning, setAdWarning] = useState('');
  // Con arte, al agendar se leen sus productos solos: se avisa para que nadie los cargue a mano.
  const [withArt, setWithArt] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [formData, setFormData] = useState<any>(null);

  const isEditing = !!initialData;

  const mutation = useMutation({
    mutationFn: async (data: any) => {
      try {
        const hasImage = data.image && data.image.length > 0;
        let uploadedImage: CampaignArtUpload | null = null;
        if (
          hasImage &&
          typeof data.image[0] === 'object' &&
          !(data.image[0].url || data.image[0].startsWith?.('http'))
        ) {
          // Ya subido y comprimido al elegirlo (resumen en el formulario): se reutiliza.
          // Si esa subida falló, se intenta acá de nuevo. Hasta 100 MB: el MMS lleva la
          // copia < 500 KB y el original queda para leer los productos al agendar.
          uploadedImage = data.uploadedArt ?? (await uploadCampaignArt(data.image[0]));
        }

        // Miniatura del linktree — sube aparte, a su propia carpeta. Acá el
        // archivo nuevo GANA sobre el guardado: si alguien la cambia, es porque
        // quiere cambiarla.
        const hasThumb = data.thumbnail && data.thumbnail.length > 0;
        let uploadedThumb = null;
        if (
          hasThumb &&
          typeof data.thumbnail[0] === 'object' &&
          !(data.thumbnail[0].url || data.thumbnail[0].startsWith?.('http'))
        ) {
          uploadedThumb = await uploadCampaignImage(data.thumbnail[0], 'campaign-thumbnails');
        }

        const payload = {
          ...data,
          // El archivo recién subido GANA. Antes `initialData?.image` iba primero:
          // al editar una campaña y cambiarle la imagen, la vieja pisaba a la
          // nueva y la campaña salía con el arte anterior. Sin archivo nuevo, se
          // conserva lo que ya tenía.
          // imageRemoved: se tocó "Quitar" → la campaña queda sin arte (SMS), no vuelve el viejo.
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
          thumbnailImage:
            uploadedThumb?.url || data.thumbnailImage || initialData?.thumbnailImage || null,
          thumbnailPublicId:
            uploadedThumb?.public_id ||
            data.thumbnailPublicId ||
            initialData?.thumbnailPublicId ||
            null,
          customAudience: totalAudience,
          platform: provider || '',
          sourceTn: data.shortCode ? SHORT_CODE : phoneNumber || DEFAULT_INFOBIP_SENDER,
        };

        delete (payload as any).thumbnail;
        delete (payload as any).shortCode;
        delete (payload as any).imageRemoved;
        delete (payload as any).uploadedArt;

        const response = isEditing
          ? await campaignClient.updateCampaign(initialData._id, payload)
          : await campaignClient.createCampaign(payload, storeId);

        // This is a separate operation: an ad failure must never prompt the user
        // to submit an already-created campaign again.
        let adFailed = false;
        if (!isEditing && data.image?.[0] instanceof File && !data.imageRemoved) {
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
          } catch (error) {
            adFailed = true;
            console.error('Campaign tablet ad failed:', error);
            setAdWarning('La campaña se creó, pero no se pudo crear su anuncio para tablets. Revisa la sección Ads antes de volver a intentarlo.');
          }
        }

        return { response, adFailed };
      } catch (error) {
        console.error('❌ API error:', error);
        throw error;
      }
    },
    onSuccess: (_res, vars) => {
      setWithArt(
        !vars?.imageRemoved && Boolean(vars?.image?.length || vars?.imageUrl || initialData?.image)
      );
      setSuccessOpen(true);
      setConfirmOpen(false);
      setFormData(null);

      if (!_res.adFailed) {
        setTimeout(() => {
          onCreate();
        }, 500);
      }
    },
    onError: (e: any) => {
      setErrorMsg(e?.response?.data?.error || e?.message || '');
      setErrorOpen(true);
      setConfirmOpen(false);
    },
  });

  const handleSubmit = (data: any) => {
    setFormData(data);
    setConfirmOpen(true);
  };

  // Lo que de verdad va a salir: el backend manda a toda la audiencia activa, salvo
  // destinatarios puntuales del piloto mixto.
  const recipients = formData?.rcsOptions?.contentTemplate?.recipients;
  const audience =
    Array.isArray(recipients) && recipients.length ? recipients.length : totalAudience;
  const hasArt =
    !formData?.imageRemoved &&
    Boolean(formData?.image?.length || formData?.imageUrl || initialData?.image);
  const summary = {
    audience,
    type:
      formData?.channel === 'mixed' ? 'Mixta (SMS/MMS + RCS)' : hasArt ? 'MMS (con imagen)' : 'SMS',
    cost: (Number(formData?.estimatedCost) || 0) * audience,
    past: !!formData?.startDate && new Date(formData.startDate).getTime() < Date.now(),
  };

  const confirmAndSend = () => {
    if (formData) {
      mutation.mutate(formData);
    }
  };

  return (
    <>
      {adWarning && (
        <Alert severity="warning" action={<Button color="inherit" onClick={onCreate}>Continuar</Button>}>
          {adWarning}
        </Alert>
      )}
      {!adWarning && <CreateCampaignForm
        onSubmit={handleSubmit}
        provider={provider}
        phoneNumber={phoneNumber}
        totalAudience={totalAudience}
        initialValues={initialData}
        isEditing={isEditing}
        storeId={storeId}
      />}

      <ConfirmDialog
        open={confirmOpen}
        severity="primary"
        title={isEditing ? 'Guardar cambios de la campaña' : 'Agendar campaña'}
        details={
          formData
            ? [
                ['Campaña', formData.title || '—'],
                ['Tipo', summary.type],
                ['Sale desde', formData.shortCode ? `Short code ${SHORT_CODE}` : phoneNumber || DEFAULT_INFOBIP_SENDER],
                ['Se envía a', `${summary.audience.toLocaleString()} clientes`],
                ['Cuándo', formData.startDate ? `${nyTime(formData.startDate)} (hora NY)` : '—'],
                ['Costo estimado', `$${summary.cost.toFixed(2)}`],
              ]
            : undefined
        }
        description={
          summary.past ? (
            <Alert severity="warning">Esa hora ya pasó: la campaña saldría de inmediato.</Alert>
          ) : undefined
        }
        confirmLabel={
          mutation.isPending ? 'Subiendo y guardando…' : isEditing ? 'Guardar cambios' : 'Agendar campaña'
        }
        loading={mutation.isPending}
        onConfirm={confirmAndSend}
        onClose={() => setConfirmOpen(false)}
      />

      <Snackbar
        open={successOpen}
        autoHideDuration={6000}
        onClose={() => setSuccessOpen(false)}
      >
        <Alert
          onClose={() => setSuccessOpen(false)}
          severity="success"
          sx={{ width: '100%' }}
        >
          ¡Campaña {isEditing ? 'actualizada' : 'creada'} con éxito!
          {withArt &&
            ' Los productos del arte se cargan solos a la lista de la tienda; te avisamos en la campana.'}
        </Alert>
      </Snackbar>

      <Snackbar
        open={errorOpen}
        autoHideDuration={6000}
        onClose={() => setErrorOpen(false)}
      >
        <Alert
          onClose={() => setErrorOpen(false)}
          severity="error"
          sx={{ width: '100%' }}
        >
          Hubo un error al {isEditing ? 'editar' : 'crear'} la campaña.{' '}
          {errorMsg || 'Inténtalo de nuevo.'}
        </Alert>
      </Snackbar>
    </>
  );
}
