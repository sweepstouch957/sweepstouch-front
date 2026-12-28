'use client';

/**
 * Envío del editor RCS: inmediato (sms-worker /api/rcs/send — prueba a números o envío real a
 * los primeros N) o campaña programada (campaign-service, channel "rcs"). Maneja la
 * confirmación, los avisos y el refresco del listado.
 */
import { useInvalidateCampaigns } from '@/hooks/fetching/campaigns/useInvalidateCampaigns';
import { campaignClient } from '@/services/campaing.service';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { useCampaignStore } from '../form/useCampaignForm';
import { isPastSchedule, PAST_SCHEDULE_PROBLEM, type RcsBuilderApi } from './use-rcs-builder';

const INACTIVE_STORE = 'La tienda está inactiva: no se le pueden enviar ni agendar campañas.';

export function useRcsSubmit({
  b,
  storeId,
  storeSlug,
  phoneNumber,
  onCreate,
}: {
  b: RcsBuilderApi;
  storeId: string;
  storeSlug: string;
  phoneNumber: string;
  onCreate: () => void;
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const invalidateCampaigns = useInvalidateCampaigns();
  const storeInactive = useCampaignStore(storeId).inactive;

  const mutation = useMutation({
    mutationFn: async () => {
      const contentTemplate = b.contentTemplate();
      const validityPeriod =
        b.validityAmount > 0 ? { amount: b.validityAmount, timeUnit: b.validityUnit } : undefined;

      if (b.sendsNow) {
        return campaignClient.sendRcsNow({
          storeId,
          storeSlug,
          // "Primeros N": nunca más que la base (el tope ya no es sólo lo que se ve en pantalla).
          ...(b.audMode === 'numbers' ? { phones: b.parsedNumbers } : { limit: b.audienceCount }),
          contentTemplate,
          validityPeriod,
          failoverText: b.failover,
        });
      }
      return campaignClient.createCampaign(
        {
          title: b.title,
          description: `Campaña RCS (${b.msgType})`,
          content: b.failover,
          startDate: b.startDate,
          channel: 'rcs',
          customAudience: b.totalAudience,
          platform: 'infobip',
          sourceTn: phoneNumber,
          rcsOptions: { contentTemplate, validityPeriod },
        } as any,
        storeId
      );
    },
    onSuccess: (r: any) => {
      setConfirmOpen(false);
      if (b.sendsNow) {
        const skipped = r?.notInBase?.length ? ` (${r.notInBase.length} no están en la base)` : '';
        const notify = r?.success ? toast.success : toast.error;
        notify(`Enviado ahora a ${r?.delivered ?? 0}/${r?.recipients ?? 0} 📲${skipped}`);
        return;
      }
      invalidateCampaigns(storeId);
      toast.success('¡Campaña RCS creada! 🎉');
      onCreate();
    },
    onError: (e: any) => {
      setConfirmOpen(false);
      toast.error(
        e?.response?.data?.error ||
          (b.sendsNow ? 'Error enviando el RCS' : 'Error creando la campaña RCS')
      );
    },
  });

  /** CTA del último paso: valida todo y abre la confirmación. */
  const requestSend = () => {
    b.markAllAttempted();
    if (storeInactive) {
      toast.error(INACTIVE_STORE);
      return;
    }
    // La hora pudo vencer mientras se armaba el mensaje: se revisa con el reloj de ahora.
    if (!b.sendsNow && isPastSchedule(b.startDate)) {
      toast.error(PAST_SCHEDULE_PROBLEM);
      b.setActiveStep(2);
      return;
    }
    if (b.canSubmit) setConfirmOpen(true);
  };

  return { mutation, confirmOpen, setConfirmOpen, requestSend, storeInactive };
}
