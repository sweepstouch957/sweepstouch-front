'use client';

/**
 * Formulario de campaña a tienda (crear y editar). Un solo flujo de arriba abajo, en el orden
 * en que se arma una campaña: mensaje → imagen → audiencia → cuándo sale. Lo que se usa de vez
 * en cuando (lista de productos, nota interna, RCS) queda plegado al final.
 *
 * Este archivo sólo compone: cada paso vive en `form/` y lee el formulario con
 * `useFormContext`/`useWatch`, así escribir el texto no repinta la pantalla entera.
 */
import { useUnsavedChanges } from '@/hooks/use-unsaved-changes';
import { SHORT_CODE } from '@/services/store.service';
import { Grid, Stack } from '@mui/material';
import { useRef } from 'react';
import { FormProvider, useForm, type FieldErrors } from 'react-hook-form';
import toast from 'react-hot-toast';
import AudienceSection from './form/AudienceSection';
import { buildRcsOptions, recipientPhonesOf, recipientsProblem } from './form/campaignPayload';
import ExtrasSection from './form/ExtrasSection';
import ImageSection from './form/ImageSection';
import MessageSection from './form/MessageSection';
import PreviewColumn from './form/PreviewColumn';
import RcsSection from './form/RcsSection';
import ScheduleSection from './form/ScheduleSection';
import SenderBanner from './form/SenderBanner';
import SendSummary from './form/SendSummary';
import { findShortenerDomains } from './form/shortenerLinks';
import SubmitBar from './form/SubmitBar';
import type { CampaignFormInputs } from './form/types';
import { useCampaignDerived, useCampaignStore } from './form/useCampaignForm';
import { useMixedRcs } from './form/useMixedRcs';
import { mixedTemplateFromCustom, smsTemplateToRcsBody } from './MixedRcsEditor';
import type { AppliedTemplate } from './templates/CampaignTemplatePicker';
import { useCampaignArtUpload } from './useCampaignArtUpload';

export default function CreateCampaignForm({
  onSubmit,
  provider,
  phoneNumber,
  totalAudience,
  initialValues,
  isEditing = false,
  storeId,
}: {
  /** Para la vista previa (nombre, dirección y catálogo de la tienda). */
  storeId?: string;
  onSubmit: (data: CampaignFormInputs) => void;
  provider: string;
  phoneNumber: string;
  totalAudience: number;
  initialValues?: Partial<CampaignFormInputs>;
  isEditing?: boolean;
}) {
  const savedRcs = initialValues?.rcsOptions as
    | { mixedRatio?: number; contentTemplate?: { recipients?: unknown[] } }
    | undefined;
  const savedImage = typeof initialValues?.image === 'string' ? initialValues.image : undefined;
  const savedRecipients = (savedRcs?.contentTemplate?.recipients || []).map(String);

  const form = useForm<CampaignFormInputs>({
    defaultValues: {
      title: initialValues?.title || '',
      description: initialValues?.description || '',
      productList: initialValues?.productList || '',
      content: initialValues?.content || '',
      // Sin fecha por defecto: "ahora" vencía al minuto y el envío fallaba con "ya pasó".
      startDate: initialValues?.startDate ? new Date(initialValues.startDate) : null,
      linktree: initialValues?.linktree ?? false,
      channel: initialValues?.channel === 'mixed' ? 'mixed' : 'sms',
      rcsImage: initialValues?.rcsImage || null,
      rcsImagePublicId: initialValues?.rcsImagePublicId || null,
      audienceMode: savedRecipients.length ? 'some' : 'all',
      recipients: savedRecipients,
    },
    mode: 'onBlur',
  });
  const { control, handleSubmit, setValue } = form;
  // Salir con la campaña a medio armar pide confirmación.
  useUnsavedChanges(form.formState.isDirty);

  const contentRef = useRef<HTMLTextAreaElement | null>(null);
  const store = useCampaignStore(storeId);
  // El arte se sube y comprime al elegirlo: el resumen de la conversión se ve antes de crear.
  const art = useCampaignArtUpload();
  const rcs = useMixedRcs({
    form,
    storeId,
    storeSlug: store.slug,
    savedTemplate: savedRcs?.contentTemplate,
    savedImage,
    uploadedArtUrl: art.result?.url,
  });
  const { campaignType, audienceCount, unitCost } = useCampaignDerived(control, totalAudience, {
    type: initialValues?.type,
    image: savedImage,
  });

  const isPhoneMissing = !phoneNumber?.trim();
  // Una campaña ya creada se puede seguir editando; lo que no se permite es agendar nuevas.
  const storeInactive = store.inactive && !isEditing;
  const sender = store.shortCode ? `${SHORT_CODE} (short code)` : phoneNumber;

  // Plantilla elegida (de la tienda o base): carga título + texto (+ nota y canal si los
  // tiene). Nunca por defecto: sólo desde el botón Plantillas, que confirma si ya hay texto.
  const applyTemplate = (t: AppliedTemplate) => {
    setValue('content', t.content, { shouldDirty: true, shouldValidate: true });
    if (t.title) setValue('title', t.title, { shouldDirty: true, shouldValidate: true });
    if (t.description) setValue('description', t.description, { shouldDirty: true });
    if (t.channel) setValue('channel', t.channel, { shouldDirty: true });
    // RCS: el cuerpo es el MISMO texto que el SMS (el saludo ya va adentro).
    if (t.channel === 'mixed') {
      rcs.setCustom((prev) => ({
        ...prev,
        body: smsTemplateToRcsBody(t.content),
        greeting: '',
        title: prev.title || '#brand',
      }));
    }
    toast.success(`Plantilla aplicada: ${t.name}`);
    contentRef.current?.focus();
  };

  const submit = ({ recipients, audienceMode, ...values }: CampaignFormInputs) => {
    // El botón ya se bloquea con un acortador; esto cubre el Enter dentro de un campo.
    if (findShortenerDomains(values.content || '').length) {
      toast.error('Quita el link acortado del mensaje para poder enviar.');
      return;
    }
    if (storeInactive) {
      toast.error('La tienda está inactiva: no se le pueden agendar campañas.');
      return;
    }
    // Última barrera: "Sólo algunos números" sin un número completo no sale a nadie.
    const mode = audienceMode === 'some' || recipients?.length ? 'some' : 'all';
    const audienceProblem = recipientsProblem(mode, recipients);
    if (audienceProblem) {
      toast.error(audienceProblem);
      return;
    }
    const rcsOptions = buildRcsOptions({
      isMixed: values.channel === 'mixed',
      phones: recipientPhonesOf(recipients),
      audienceMode: mode,
      mixedTemplate: mixedTemplateFromCustom(rcs.custom),
      saved: savedRcs,
    });
    onSubmit({
      ...values,
      estimatedCost: unitCost,
      shortCode: store.shortCode,
      ...(art.result ? { uploadedArt: art.result } : {}),
      ...(rcsOptions ? { rcsOptions } : {}),
    });
  };

  const onInvalid = (errors: FieldErrors<CampaignFormInputs>) => {
    const first = Object.values(errors)[0];
    toast.error(String(first?.message || 'Revisa los campos marcados en rojo.'));
  };

  return (
    <FormProvider {...form}>
      <form onSubmit={handleSubmit(submit, onInvalid)}>
        <SenderBanner
          storeName={store.name}
          phoneNumber={phoneNumber}
          shortCode={store.shortCode}
          missing={isPhoneMissing}
          provider={provider}
          campaignType={campaignType}
        />
        <Grid
          container
          spacing={2}
          alignItems="flex-start"
        >
          <Grid
            item
            xs={12}
            lg={8}
          >
            <Stack gap={2}>
              <MessageSection
                storeId={storeId}
                contentRef={contentRef}
                onApplyTemplate={applyTemplate}
              />
              <ImageSection
                art={art}
                savedImage={savedImage}
                campaignType={campaignType}
              />
              <AudienceSection
                storeId={storeId}
                totalAudience={totalAudience}
              />
              <ScheduleSection isEditing={isEditing} />
              <ExtrasSection
                storeSlug={store.slug}
                defaultExpanded={!!(initialValues?.productList || initialValues?.description)}
              />
              <RcsSection
                rcs={rcs}
                store={store}
              />
            </Stack>
          </Grid>
          <Grid
            item
            xs={12}
            lg={4}
          >
            <PreviewColumn
              storeId={storeId}
              savedImage={savedImage}
              rcs={rcs}
              store={store}
            >
              <SendSummary
                sender={isPhoneMissing ? '—' : sender}
                campaignType={campaignType}
                audienceCount={audienceCount}
                unitCost={unitCost}
                isPhoneMissing={isPhoneMissing}
                isEditing={isEditing}
              />
            </PreviewColumn>
          </Grid>
        </Grid>
        <SubmitBar
          isPhoneMissing={isPhoneMissing}
          storeInactive={storeInactive}
          info={`${campaignType} · ${audienceCount.toLocaleString()} clientes${
            rcs.active ? ' · con RCS' : ''
          }`}
          label={isEditing ? 'Actualizar campaña' : 'Crear campaña'}
          busy={art.busy}
        />
      </form>
    </FormProvider>
  );
}
