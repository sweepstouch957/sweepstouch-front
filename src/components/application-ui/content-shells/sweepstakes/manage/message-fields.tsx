'use client';

import type { ConfirmationRcs } from '@/services/sweepstakes.service';
import { Stack, TextField } from '@mui/material';
import { useId } from 'react';
import { Controller, useFormContext, useWatch } from 'react-hook-form';
import ChoiceCards from '../form/choice-cards';
import ImageField from '../form/image-field';
import Question, { inputSx } from '../form/question';
import { BUTTON_ACTIONS, FALLBACK_BUTTON, LIMITS, REFERRAL_TOKEN, TOKENS } from './confirmation-model';
import TokenField from './token-field';

interface Props {
  sweepstakeName?: string;
  uploading: boolean;
  onPickImage: (file: File) => void;
}

/** Imagen, título, mensaje y botón, en el orden en que se ven en el teléfono. */
export default function MessageFields({ sweepstakeName, uploading, onPickImage }: Props) {
  const id = useId();
  const { control, setValue, register } = useFormContext<ConfirmationRcs>();
  const [imageUrl, buttonAction] = useWatch({ control, name: ['imageUrl', 'buttonAction'] });
  const { ref: titleRef, ...titleField } = register('title');
  const { ref: buttonTextRef, ...buttonTextField } = register('buttonText');

  return (
    <Stack
      gap={2.5}
      sx={{ minWidth: 0 }}
    >
      <Question
        label="Imagen"
        help="Va arriba del mensaje. Mejor horizontal y de menos de 1 MB. Sin imagen llega sólo el texto."
        optional
      >
        <ImageField
          label="Imagen del mensaje"
          image={imageUrl}
          ratio={16 / 9}
          busy={uploading}
          onFile={onPickImage}
          onClear={() => setValue('imageUrl', '', { shouldDirty: true })}
        />
      </Question>

      {imageUrl && (
        <Question
          label="Título"
          help="Va en negrita debajo de la imagen. Si lo dejas vacío, sale el nombre del sorteo."
          htmlFor={`${id}-title`}
          optional
        >
          <TextField
            {...titleField}
            id={`${id}-title`}
            inputRef={titleRef}
            placeholder={sweepstakeName}
            inputProps={{ maxLength: LIMITS.title }}
            size="small"
            fullWidth
            sx={inputSx}
          />
        </Question>
      )}

      <Question
        label="Mensaje"
        help="Lo que lee la persona. Los botones de abajo agregan sus datos: en el texto se ven entre llaves y al enviarse se cambian por los de cada quien."
        htmlFor={`${id}-text`}
      >
        <Controller
          control={control}
          name="text"
          render={({ field, fieldState }) => (
            <TokenField
              id={`${id}-text`}
              value={field.value}
              onChange={field.onChange}
              tokens={TOKENS}
              placeholder="¡Hola! Ya estás participando. Muestra tu cupón en la caja."
              multiline
              minRows={4}
              inputProps={{ maxLength: LIMITS.text }}
              error={!!fieldState.error}
              helperText={fieldState.error?.message}
            />
          )}
        />
      </Question>

      <Question
        label="Texto del botón"
        help={`El botón va debajo del mensaje. Hasta ${LIMITS.buttonText} letras; si lo dejas vacío dirá «${FALLBACK_BUTTON}».`}
        htmlFor={`${id}-button`}
      >
        <TextField
          {...buttonTextField}
          id={`${id}-button`}
          inputRef={buttonTextRef}
          placeholder="Ver mi cupón"
          inputProps={{ maxLength: LIMITS.buttonText }}
          size="small"
          fullWidth
          sx={inputSx}
        />
      </Question>

      <Question
        label="¿A dónde lleva el botón?"
        help="La página que se abre cuando la persona lo toca."
      >
        <ChoiceCards
          ariaLabel="A dónde lleva el botón"
          value={buttonAction || 'success'}
          onChange={(value) =>
            setValue('buttonAction', value as ConfirmationRcs['buttonAction'], { shouldDirty: true })
          }
          options={BUTTON_ACTIONS}
        />
      </Question>

      {buttonAction === 'url' && (
        <Question
          label="Enlace del botón"
          help="La dirección completa de la página. Puede llevar el código de invitación de cada persona."
          htmlFor={`${id}-url`}
        >
          <Controller
            control={control}
            name="buttonUrl"
            render={({ field, fieldState }) => (
              <TokenField
                id={`${id}-url`}
                value={field.value}
                onChange={(value) => field.onChange(value.trim())}
                tokens={[REFERRAL_TOKEN]}
                placeholder="https://…"
                error={!!fieldState.error}
                helperText={fieldState.error?.message}
              />
            )}
          />
        </Question>
      )}
    </Stack>
  );
}
