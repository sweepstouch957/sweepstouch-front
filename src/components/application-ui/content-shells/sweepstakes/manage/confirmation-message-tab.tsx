'use client';

import {
  kitButton,
  PanelCard,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { useUnsavedChanges } from '@/hooks/use-unsaved-changes';
import type { ConfirmationRcs } from '@/services/sweepstakes.service';
import { zodResolver } from '@hookform/resolvers/zod';
import { Box, Button, FormControlLabel, Stack, Switch, Typography } from '@mui/material';
import { Controller, FormProvider, useForm } from 'react-hook-form';
import { EMPTY_MESSAGE, messageSchema } from './confirmation-model';
import MessageFields from './message-fields';
import PhonePreview from './phone-preview';
import { useImageUpload } from './use-image-upload';

interface Props {
  saved?: ConfirmationRcs;
  sweepstakeName?: string;
  saving: boolean;
  onSave: (message: ConfirmationRcs) => void;
}

/** El mensaje que recibe la persona cuando confirma su número en la página del sorteo. */
export default function ConfirmationMessageTab({ saved, sweepstakeName, saving, onSave }: Props) {
  const form = useForm<ConfirmationRcs>({
    resolver: zodResolver(messageSchema),
    defaultValues: EMPTY_MESSAGE,
    // `values` sólo reinicia si cambió lo guardado: volver a consultar no borra lo que se escribe.
    values: { ...EMPTY_MESSAGE, ...saved },
  });
  const { isDirty } = form.formState;
  useUnsavedChanges(isDirty);
  const { uploading, upload } = useImageUpload('sweepstakes-rcs', (url) =>
    form.setValue('imageUrl', url, { shouldDirty: true })
  );
  const message = form.watch();

  return (
    <FormProvider {...form}>
      <PanelCard
        aria-label="Mensaje de confirmación"
        sx={{ p: { xs: 1.75, sm: 2.25 } }}
      >
        <Stack
          component="form"
          noValidate
          gap={2.5}
          onSubmit={form.handleSubmit((values) => onSave(values))}
        >
          <Box>
            <Controller
              control={form.control}
              name="enabled"
              render={({ field }) => (
                <FormControlLabel
                  control={
                    <Switch
                      checked={!!field.value}
                      onChange={(event) => field.onChange(event.target.checked)}
                    />
                  }
                  label="Enviar un mensaje con imagen y botón"
                  sx={{ '& .MuiFormControlLabel-label': { fontSize: 14, fontWeight: 700 } }}
                />
              )}
            />
            <Typography sx={{ fontSize: 13, color: 'text.secondary', lineHeight: 1.5, maxWidth: 760 }}>
              {message.enabled
                ? 'Le llega a la persona cuando confirma su número en la página del sorteo. Es un mensaje RCS: como uno de texto, pero con imagen y botón. Si su teléfono no lo acepta, recibe el mensaje de texto de siempre.'
                : 'Apagado: la persona recibe el mensaje de texto de siempre cuando confirma su número. Actívalo para mandarle uno con imagen y botón.'}
            </Typography>
          </Box>

          {message.enabled && (
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) 320px' },
                gap: { xs: 3, md: 4 },
                alignItems: 'start',
              }}
            >
              <MessageFields
                sweepstakeName={sweepstakeName}
                uploading={uploading}
                onPickImage={upload}
              />
              <PhonePreview
                message={message}
                sweepstakeName={sweepstakeName}
              />
            </Box>
          )}

          <Stack
            direction="row"
            flexWrap="wrap"
            justifyContent="flex-end"
            alignItems="center"
            gap={1.5}
          >
            {isDirty && (
              <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>
                Tienes cambios sin guardar
              </Typography>
            )}
            <Button
              type="submit"
              disabled={!isDirty || saving || uploading}
              sx={kitButton.primary}
            >
              {saving ? 'Guardando…' : 'Guardar mensaje'}
            </Button>
          </Stack>
        </Stack>
      </PanelCard>
    </FormProvider>
  );
}
