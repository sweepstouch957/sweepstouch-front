'use client';

import { Box, InputAdornment, TextField } from '@mui/material';
import { useController, useFormContext } from 'react-hook-form';
import type { SweepstakeFormValues } from './form-model';
import Question, { inputSx } from './question';

/** Un color: se toca el cuadrito para elegirlo o se pega su código. */
export default function ColorField({
  name,
  label,
  help,
  fallback,
}: {
  name: 'mainColor' | 'secondaryColor';
  label: string;
  help: string;
  fallback: string;
}) {
  const { control } = useFormContext<SweepstakeFormValues>();
  const { field } = useController({ control, name });
  const color = field.value || fallback;
  const id = `sorteo-${name}`;

  return (
    <Question
      label={label}
      help={help}
      htmlFor={id}
    >
      <TextField
        id={id}
        size="small"
        value={color}
        onChange={(e) => field.onChange(e.target.value)}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <Box
                component="input"
                type="color"
                value={color}
                aria-label={`Elegir ${label.toLowerCase()}`}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => field.onChange(e.target.value)}
                sx={{ width: 28, height: 28, p: 0, border: 0, bgcolor: 'transparent', cursor: 'pointer' }}
              />
            </InputAdornment>
          ),
        }}
        sx={inputSx}
      />
    </Question>
  );
}
