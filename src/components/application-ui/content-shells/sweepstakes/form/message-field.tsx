'use client';

import { FilterPill } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import { Box, TextField } from '@mui/material';
import { useRef } from 'react';
import { useFormContext } from 'react-hook-form';
import {
  DEFAULT_MESSAGE,
  hasCodeToken,
  hasStoreToken,
  isEventType,
  type SweepstakeFormValues,
} from './form-model';
import Question, { inputSx } from './question';

/** El mensaje que le llega al cliente. La tienda y el código se agregan con botones. */
export default function MessageField() {
  const { register, watch, getValues, setValue, formState } = useFormContext<SweepstakeFormValues>();
  const box = useRef<HTMLTextAreaElement | null>(null);
  const message = watch('participationMessage') || '';
  const unused = isEventType(watch('optinType'));
  const { ref, ...field } = register('participationMessage');

  const write = (next: string) =>
    setValue('participationMessage', next, { shouldDirty: true, shouldValidate: true });

  /** Lo agrega donde está el cursor y deja el cursor después. */
  const insert = (token: string) => {
    const text = getValues('participationMessage') || '';
    const start = box.current?.selectionStart ?? text.length;
    const end = box.current?.selectionEnd ?? text.length;
    write(text.slice(0, start) + token + text.slice(end));
    requestAnimationFrame(() => {
      box.current?.focus();
      box.current?.setSelectionRange(start + token.length, start + token.length);
    });
  };

  const token = (label: string, value: string, present: boolean) => (
    <FilterPill
      label={label}
      active={present}
      onClick={() => insert(value)}
      endIcon={present ? <CheckRoundedIcon sx={{ fontSize: 16 }} /> : <AddRoundedIcon sx={{ fontSize: 16 }} />}
    />
  );

  return (
    <Question
      label="Mensaje para el cliente"
      help={
        unused
          ? 'En los eventos no se manda este mensaje: puedes dejarlo como está.'
          : 'Le llega al teléfono apenas se registra. Tiene que llevar el nombre de la tienda y su código.'
      }
      htmlFor="sorteo-mensaje"
      optional={unused}
    >
      <TextField
        id="sorteo-mensaje"
        multiline
        minRows={3}
        inputRef={(element) => {
          ref(element);
          box.current = element;
        }}
        {...field}
        error={!!formState.errors.participationMessage}
        helperText={formState.errors.participationMessage?.message}
        sx={inputSx}
      />
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
        {token('Nombre de la tienda', '#StoreName', hasStoreToken(message))}
        {token('Código del cliente', '#Codigo', hasCodeToken(message))}
        {message !== DEFAULT_MESSAGE && (
          <FilterPill
            label="Volver al mensaje de siempre"
            onClick={() => write(DEFAULT_MESSAGE)}
          />
        )}
      </Box>
    </Question>
  );
}
