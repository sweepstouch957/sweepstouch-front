'use client';

import { kitButton } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { Button, Stack, TextField } from '@mui/material';
import { useId, useState } from 'react';
import Question, { inputSx } from '../form/question';

interface Props {
  label: string;
  help: string;
  placeholder: string;
  /** El enlace ya guardado. */
  saved?: string;
  disabled: boolean;
  onSave: (link: string) => void;
}

/** Un enlace que se guarda aparte del resto del paso. */
export default function LinkField({ label, help, placeholder, saved = '', disabled, onSave }: Props) {
  const id = useId();
  const [link, setLink] = useState(saved);

  return (
    <Question
      label={label}
      help={help}
      htmlFor={id}
    >
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        gap={1}
      >
        <TextField
          id={id}
          type="url"
          value={link}
          onChange={(event) => setLink(event.target.value)}
          placeholder={placeholder}
          size="small"
          fullWidth
          sx={inputSx}
        />
        <Button
          onClick={() => onSave(link)}
          disabled={disabled || !link}
          sx={kitButton.outline}
        >
          Guardar enlace
        </Button>
      </Stack>
    </Question>
  );
}
