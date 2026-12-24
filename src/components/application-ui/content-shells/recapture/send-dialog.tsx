'use client';

/**
 * Agenda la campaña de recaptura: una campaña normal de la tienda INACTIVA (de ahí sale
 * la audiencia) con `recaptureTargetStore`, que deja fuera a quien ya está en la tienda
 * destino. Nombre, mensaje, imagen y fecha son libres; el link sugerido es el linktree
 * corto de la tienda activa.
 */
import { kitButton } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { alertSx } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import { useConfirm } from '@/components/base/confirm';
import type { RecaptureNeighbor, RecaptureRow } from '@/services/recapture.service';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useEffect, useMemo, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import {
  campaignDefaults,
  campaignSchema,
  friendlyDateTime,
  suggestedMessage,
  textMessageParts,
  type CampaignFormValues,
} from './campaign-form';
import { num, numbersOf } from './recapture-model';
import { dialogPaperSx, dialogTitleSx } from './recapture-ui';
import { useScheduleRecapture, useStoreShortLink } from './use-recapture';

type Props = {
  source: RecaptureRow['store'];
  target: RecaptureNeighbor;
  onClose: () => void;
  onSent: () => void;
};

/** Se monta sólo mientras está abierto: cada vez arranca con el mensaje de esa pareja de tiendas. */
export function RecaptureSendDialog({ source, target, onClose, onSent }: Props) {
  const confirm = useConfirm();
  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<CampaignFormValues>({
    resolver: zodResolver(campaignSchema),
    // La fecha avisa apenas se elige una que ya pasó, sin esperar al botón.
    mode: 'onChange',
    defaultValues: campaignDefaults(source, target),
  });
  const content = useWatch({ control, name: 'content' });

  const [image, setImage] = useState<File | null>(null);
  const preview = useMemo(() => (image ? URL.createObjectURL(image) : ''), [image]);
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  const link = useStoreShortLink(target.slug);
  const send = useScheduleRecapture({ sourceId: source.id, targetId: target.id }, onSent);

  // El mensaje se arma cuando llega el link (o falla y se usa el largo), y de nuevo si se borra entero.
  useEffect(() => {
    if (content || link.isLoading) return;
    setValue('content', suggestedMessage(source.name, target, link.data?.shortUrl), {
      shouldValidate: true,
    });
  }, [link.isLoading, link.data, content, source.name, target, setValue]);

  const nobodyLeft = target.recoverable === 0;

  const askAndSend = (values: CampaignFormValues) =>
    void confirm({
      title: '¿Agendar esta invitación?',
      description:
        'Se les manda un mensaje de verdad y tiene costo. Hasta que salga se puede cancelar desde la lista de campañas; después ya no.',
      details: [
        ['Lo reciben', numbersOf(target.recoverable)],
        ['Eran clientes de', `${source.name} (inactiva)`],
        ['Se les invita a', target.name],
        ['Tipo de mensaje', image ? 'Con imagen' : 'Sólo texto'],
        ['Sale el', friendlyDateTime(new Date(values.when))],
      ],
      confirmLabel: 'Sí, agendar',
      cancelLabel: 'No, revisar',
      severity: 'primary',
    }).then((ok) => ok && send.mutate({ values, image }));

  const { ref: titleRef, ...titleField } = register('title');
  const { ref: whenRef, ...whenField } = register('when');

  const parts = textMessageParts(content.length);
  // Con imagen no se parte en varios mensajes de texto: sólo importa el largo.
  const messageSize = image
    ? `${content.length} letras y espacios`
    : `${content.length} letras y espacios · cuenta como ${parts} ${
        parts === 1 ? 'mensaje de texto' : 'mensajes de texto'
      } por número`;

  return (
    <Dialog
      open
      onClose={send.isPending ? undefined : onClose}
      fullWidth
      maxWidth="sm"
      aria-labelledby="recapture-send-title"
      PaperProps={{
        component: 'form',
        noValidate: true,
        onSubmit: handleSubmit(askAndSend),
        sx: dialogPaperSx,
      }}
    >
      <DialogTitle
        id="recapture-send-title"
        sx={dialogTitleSx}
      >
        Invitación para los números de {source.name}
      </DialogTitle>
      <DialogContent>
        <Stack gap={2}>
          <Typography sx={{ fontSize: 13.5, color: 'text.secondary' }}>
            Les llega a los <b>{num(target.recoverable)}</b> números de <b>{source.name}</b>{' '}
            (inactiva) que todavía no son clientes de <b>{target.name}</b>.
            {target.alreadyThere > 0 &&
              ` Los ${num(target.alreadyThere)} que ya lo son no la reciben.`}
          </Typography>

          <TextField
            {...titleField}
            inputRef={titleRef}
            label="Nombre de la campaña"
            fullWidth
            inputProps={{ maxLength: 120 }}
            error={Boolean(errors.title)}
            helperText={errors.title?.message || 'Con este nombre aparece en la lista de campañas.'}
          />

          {/* Controlado: el mensaje sugerido llega después de abrir y la caja tiene que crecer con él. */}
          <Controller
            name="content"
            control={control}
            render={({ field }) => (
              <TextField
                name={field.name}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                inputRef={field.ref}
                label="Mensaje que reciben"
                fullWidth
                multiline
                minRows={4}
                disabled={link.isLoading}
                error={Boolean(errors.content)}
                helperText={errors.content?.message || messageSize}
              />
            )}
          />

          <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.25 }}>
            {preview && (
              <Box
                component="img"
                src={preview}
                alt="Imagen de la invitación"
                sx={{
                  width: 72,
                  height: 96,
                  objectFit: 'cover',
                  borderRadius: '10px',
                  border: '1px solid',
                  borderColor: 'divider',
                }}
              />
            )}
            <Button
              component="label"
              disabled={send.isPending}
              sx={kitButton.outline}
            >
              {image ? 'Cambiar la imagen' : 'Agregar una imagen (opcional)'}
              <input
                hidden
                type="file"
                accept="image/*"
                onChange={(e) => {
                  setImage(e.target.files?.[0] ?? null);
                  e.target.value = '';
                }}
              />
            </Button>
            {image && (
              <Button
                disabled={send.isPending}
                onClick={() => setImage(null)}
                sx={kitButton.outline}
              >
                Quitar la imagen
              </Button>
            )}
          </Box>

          <TextField
            {...whenField}
            inputRef={whenRef}
            label="Día y hora de envío"
            type="datetime-local"
            fullWidth
            InputLabelProps={{ shrink: true }}
            error={Boolean(errors.when)}
            helperText={errors.when?.message || 'En la hora de tu computadora.'}
          />

          <Alert
            severity="info"
            sx={alertSx}
          >
            Queda como una campaña {image ? 'con imagen' : 'de texto'} de {source.name}. Aparece en
            la lista de campañas y ahí se puede cancelar antes de que salga.
          </Alert>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5, flexWrap: 'wrap', rowGap: 1 }}>
        <Button
          onClick={onClose}
          disabled={send.isPending}
          sx={kitButton.outline}
        >
          Cancelar
        </Button>
        <Button
          type="submit"
          disabled={send.isPending || nobodyLeft}
          sx={kitButton.primary}
        >
          {send.isPending
            ? 'Agendando…'
            : nobodyLeft
              ? 'No queda nadie por invitar'
              : `Agendar para ${numbersOf(target.recoverable)}`}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
