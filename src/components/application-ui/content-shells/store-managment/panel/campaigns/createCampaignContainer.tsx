'use client';

import ConfirmDialog from '@/components/base/confirm-dialog';
import { DEFAULT_INFOBIP_SENDER, SHORT_CODE } from '@/services/store.service';
import { Alert, Button } from '@mui/material';
import { useState } from 'react';
import CreateCampaignForm from './create-campaing';
import { nyTime } from './form/nyTime';
import { hasCampaignArt, useSaveCampaign } from './form/useSaveCampaign';

interface CampaignFormContainerProps {
  storeId: string;
  provider: string;
  phoneNumber: string;
  totalAudience: number;
  initialData?: any;
  onCreate: () => void;
}

/**
 * Contenedor del formulario de campaña (crear y editar): recibe los valores del formulario,
 * pide confirmación con lo que de verdad va a salir y guarda. El guardado, sus avisos y el
 * refresco del listado viven en `useSaveCampaign`.
 */
export default function CampaignFormContainer({
  storeId,
  provider,
  phoneNumber,
  totalAudience,
  initialData,
  onCreate,
}: CampaignFormContainerProps) {
  // Lo que el formulario mandó y espera confirmación.
  const [formData, setFormData] = useState<any>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const isEditing = !!initialData;
  const mutation = useSaveCampaign({
    storeId,
    provider,
    phoneNumber,
    totalAudience,
    initialData,
    onSaved: onCreate,
  });
  // La campaña se creó pero su anuncio de tablets no: se avisa y se sigue a mano.
  const adFailed = !!mutation.data?.adFailed;

  const handleSubmit = (data: any) => {
    setFormData(data);
    setConfirmOpen(true);
  };

  const confirmAndSend = () => {
    if (!formData) return;
    mutation.mutate(formData, { onSettled: () => setConfirmOpen(false) });
  };

  // Lo que de verdad va a salir: el backend manda a toda la audiencia activa, salvo
  // destinatarios puntuales (que viajan en rcsOptions.contentTemplate.recipients).
  const recipients = formData?.rcsOptions?.contentTemplate?.recipients;
  const audience =
    Array.isArray(recipients) && recipients.length ? recipients.length : totalAudience;
  const summary = {
    audience,
    type:
      formData?.channel === 'mixed'
        ? 'Mixta (SMS/MMS + RCS)'
        : hasCampaignArt(formData, initialData)
          ? 'MMS (con imagen)'
          : 'SMS',
    cost: (Number(formData?.estimatedCost) || 0) * audience,
    past: !!formData?.startDate && new Date(formData.startDate).getTime() < Date.now(),
  };

  return (
    <>
      {adFailed ? (
        <Alert
          severity="warning"
          action={
            <Button
              color="inherit"
              onClick={onCreate}
            >
              Continuar
            </Button>
          }
        >
          La campaña se creó, pero no se pudo crear su anuncio para tablets. Revisa la sección Ads
          antes de volver a intentarlo.
        </Alert>
      ) : (
        <CreateCampaignForm
          onSubmit={handleSubmit}
          provider={provider}
          phoneNumber={phoneNumber}
          totalAudience={totalAudience}
          initialValues={initialData}
          isEditing={isEditing}
          storeId={storeId}
        />
      )}

      <ConfirmDialog
        open={confirmOpen}
        severity="primary"
        title={isEditing ? 'Guardar cambios de la campaña' : 'Agendar campaña'}
        details={
          formData
            ? [
                ['Campaña', formData.title || '—'],
                ['Tipo', summary.type],
                [
                  'Sale desde',
                  formData.shortCode
                    ? `Short code ${SHORT_CODE}`
                    : phoneNumber || DEFAULT_INFOBIP_SENDER,
                ],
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
          mutation.isPending
            ? 'Subiendo y guardando…'
            : isEditing
              ? 'Guardar cambios'
              : 'Agendar campaña'
        }
        loading={mutation.isPending}
        onConfirm={confirmAndSend}
        onClose={() => setConfirmOpen(false)}
      />
    </>
  );
}
