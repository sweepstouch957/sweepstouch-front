'use client';

import { FilterPill } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { Stack, TextField, Typography, type TextFieldProps } from '@mui/material';
import { useRef } from 'react';
import { inputSx } from '../form/question';
import type { PersonalToken } from './confirmation-model';

type Props = Omit<TextFieldProps, 'onChange' | 'value'> & {
  value?: string;
  onChange: (value: string) => void;
  tokens: PersonalToken[];
};

/** Campo de texto con botones que insertan, donde está el cursor, un dato de cada persona. */
export default function TokenField({ value = '', onChange, tokens, ...props }: Props) {
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);

  const insert = (tag: string) => {
    const input = inputRef.current;
    const start = input?.selectionStart ?? value.length;
    const end = input?.selectionEnd ?? start;
    onChange(value.slice(0, start) + tag + value.slice(end));
    // Después de que React pinte el texto nuevo; antes, el cursor se iría al final.
    requestAnimationFrame(() => {
      input?.focus();
      input?.setSelectionRange(start + tag.length, start + tag.length);
    });
  };

  return (
    <Stack gap={1}>
      <TextField
        {...props}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        inputRef={inputRef}
        size="small"
        fullWidth
        sx={inputSx}
      />
      <Stack
        direction="row"
        alignItems="center"
        flexWrap="wrap"
        gap={0.75}
      >
        <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>Agregar:</Typography>
        {tokens.map((token) => (
          <FilterPill
            key={token.tag}
            label={token.label}
            onClick={() => insert(token.tag)}
          />
        ))}
      </Stack>
    </Stack>
  );
}
