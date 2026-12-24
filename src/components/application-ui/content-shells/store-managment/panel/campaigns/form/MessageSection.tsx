'use client';

import { Alert, Box, Stack, TextField, Typography } from '@mui/material';
import type { ChangeEvent, MutableRefObject } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import toast from 'react-hot-toast';
import PlaceholderChips from '../messaging/PlaceholderChips';
import { smartInsert } from '../placeholderInsert';
import CampaignTemplatePicker, { type AppliedTemplate } from '../templates/CampaignTemplatePicker';
import { MAX_CONTENT, smsSegments } from './campaignPayload';
import FormSection from './FormSection';
import type { CampaignFormInputs } from './types';
import { useShortenerDomains } from './useCampaignForm';

type ContentRef = MutableRefObject<HTMLTextAreaElement | null>;

/** Paso 1: título, texto y variables. Lo de todos los días, arriba y sin pestañas. */
export default function MessageSection({
  storeId,
  contentRef,
  onApplyTemplate,
}: {
  storeId?: string;
  /** El textarea del mensaje: las variables y las plantillas escriben en él. */
  contentRef: ContentRef;
  onApplyTemplate: (t: AppliedTemplate) => void;
}) {
  const {
    register,
    setValue,
    getValues,
    formState: { errors },
  } = useFormContext<CampaignFormInputs>();
  const { ref: titleRef, ...title } = register('title', {
    required: 'Pon un título para identificar la campaña',
  });
  const {
    ref: contentFieldRef,
    onChange: onContentChange,
    ...content
  } = register('content', { required: 'Falta el texto del mensaje' });

  const tooLong = () => toast.error(`El mensaje no puede pasar de ${MAX_CONTENT} caracteres.`);

  // Pasado el tope no se acepta el cambio (ni se recorta en silencio un texto pegado): el
  // campo vuelve a lo que tenía y se avisa.
  const handleContentChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    if (e.target.value.length > MAX_CONTENT) {
      e.target.value = getValues('content') || '';
      tooLong();
      return;
    }
    void onContentChange(e);
  };

  /** Inserta la variable donde está el cursor, sólo con los espacios que hacen falta. */
  const insertPlaceholder = (token: string) => {
    const el = contentRef.current;
    if (!el) return;
    const { text, caret } = smartInsert(el.value, el.selectionStart, el.selectionEnd, token);
    if (text.length > MAX_CONTENT) {
      tooLong();
      return;
    }
    setValue('content', text, { shouldDirty: true, shouldValidate: true });
    el.setSelectionRange(caret, caret);
    el.focus();
  };

  return (
    <FormSection
      step={1}
      title="Mensaje"
      hint="El texto que recibe el cliente por SMS o MMS."
      action={
        <TemplateButton
          storeId={storeId}
          onApply={onApplyTemplate}
          getCurrent={() => ({
            title: getValues('title') || '',
            content: getValues('content') || '',
            description: getValues('description') || '',
            channel: getValues('channel') === 'mixed' ? 'mixed' : 'sms',
          })}
        />
      }
    >
      <Stack gap={2}>
        <TextField
          {...title}
          inputRef={titleRef}
          label="Título de la campaña"
          fullWidth
          // El valor lo maneja react-hook-form (no controlado): el label no se entera de un
          // setValue (plantillas), así que va siempre arriba.
          InputLabelProps={{ shrink: true }}
          error={!!errors.title}
          helperText={errors.title?.message || 'Sólo para identificarla en el panel'}
        />
        <Box>
          <TextField
            {...content}
            onChange={handleContentChange}
            inputRef={(el: HTMLTextAreaElement | null) => {
              contentFieldRef(el);
              contentRef.current = el;
            }}
            label="Texto del mensaje"
            fullWidth
            multiline
            rows={7}
            placeholder="Ej: Hola #name, aprovecha las ofertas en #storeName..."
            InputLabelProps={{ shrink: true }}
            error={!!errors.content}
            helperText={errors.content?.message}
            sx={{
              '& .MuiInputBase-root': {
                fontFamily: 'monospace',
                // 16px en móvil: por debajo de eso iOS hace zoom al enfocar el campo.
                fontSize: { xs: 16, sm: 14 },
                lineHeight: 1.6,
              },
            }}
          />
          <ContentCounter />
        </Box>
        <ShortenerAlert />
        <Box>
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ mb: 1, fontSize: 12.5 }}
          >
            Toca una variable para insertarla donde está el cursor. Se reemplaza por cliente al
            enviar.
          </Typography>
          <PlaceholderChips onInsert={insertPlaceholder} />
        </Box>
      </Stack>
    </FormSection>
  );
}

/** Botón Plantillas: avisa antes de pisar un texto ya escrito. */
function TemplateButton(
  props: Omit<React.ComponentProps<typeof CampaignTemplatePicker>, 'hasContent'>
) {
  const { control } = useFormContext<CampaignFormInputs>();
  const content = useWatch({ control, name: 'content' });
  return (
    <CampaignTemplatePicker
      {...props}
      hasContent={!!(content || '').trim()}
    />
  );
}

/** Contador en vivo. Vive aparte para que escribir no repinte la sección entera. */
function ContentCounter() {
  const { control } = useFormContext<CampaignFormInputs>();
  const length = (useWatch({ control, name: 'content' }) || '').length;
  const segments = smsSegments(length);
  return (
    <Stack
      direction="row"
      justifyContent="space-between"
      gap={2}
      sx={{ mt: 0.5 }}
    >
      <Typography
        variant="body2"
        color="text.secondary"
        sx={{ fontSize: 12.5 }}
      >
        {segments > 1
          ? `Sin imagen cuenta como ${segments} mensajes SMS (uno cada 160 caracteres).`
          : 'Cada 160 caracteres cuentan como un mensaje.'}
      </Typography>
      <Typography
        variant="body2"
        color={length > MAX_CONTENT - 150 ? 'warning.main' : 'text.secondary'}
        sx={{ fontVariantNumeric: 'tabular-nums', fontWeight: 600, flexShrink: 0 }}
      >
        {length} / {MAX_CONTENT}
      </Typography>
    </Stack>
  );
}

function ShortenerAlert() {
  const domains = useShortenerDomains();
  if (!domains.length) return null;
  return (
    <Alert severity="error">
      El mensaje tiene un link acortado ({domains.join(', ')}) que los operadores marcan como spam.
      Cámbialo por otro enlace o quítalo para poder enviar.
    </Alert>
  );
}
