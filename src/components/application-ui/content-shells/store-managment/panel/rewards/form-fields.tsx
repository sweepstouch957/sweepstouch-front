'use client';

import { Box, FormControlLabel, Switch, TextField, Typography } from '@mui/material';
import { useId, type ReactNode } from 'react';
import {
  Controller,
  get,
  useFormState,
  type Control,
  type FieldValues,
  type Path,
} from 'react-hook-form';
import { FormField, inputSx } from './form-kit';
import ImageField, { type ImageValue } from './ImageField';

interface FieldProps<T extends FieldValues> {
  control: Control<T>;
  name: Path<T>;
  label: string;
}

interface TextProps<T extends FieldValues> extends FieldProps<T> {
  placeholder?: string;
  helperText?: string;
  /** Con filas, el campo es un cuadro de texto que crece. */
  rows?: number;
}

/** Texto no controlado: escribir no repinta el formulario. */
export function TextInput<T extends FieldValues>({
  control,
  name,
  label,
  placeholder,
  helperText,
  rows,
}: TextProps<T>) {
  const id = useId();
  const { errors } = useFormState({ control, name });
  const { ref, ...field } = control.register(name);
  const error = get(errors, name)?.message as string | undefined;
  return (
    <FormField
      label={label}
      htmlFor={id}
    >
      <TextField
        id={id}
        fullWidth
        size="small"
        sx={inputSx}
        inputRef={ref}
        {...field}
        placeholder={placeholder}
        multiline={!!rows}
        minRows={rows}
        error={!!error}
        helperText={error || helperText}
      />
    </FormField>
  );
}

/**
 * Número no controlado. Se puede borrar y volver a escribir: el valor se valida
 * al guardar en vez de "corregirse" en cada tecla.
 */
export function NumberInput<T extends FieldValues>({
  control,
  name,
  label,
  helperText,
  min,
  max,
}: FieldProps<T> & { helperText?: string; min: number; max?: number }) {
  const id = useId();
  const { errors } = useFormState({ control, name });
  const { ref, ...field } = control.register(name, { valueAsNumber: true });
  const error = get(errors, name)?.message as string | undefined;
  return (
    <FormField
      label={label}
      htmlFor={id}
    >
      <TextField
        id={id}
        fullWidth
        size="small"
        type="number"
        sx={inputSx}
        inputRef={ref}
        {...field}
        inputProps={{ min, max, step: 'any' }}
        error={!!error}
        helperText={error || helperText}
      />
    </FormField>
  );
}

/** Interruptor con su explicación al lado: se lee qué hace sin abrir nada. */
export function SwitchInput<T extends FieldValues>({
  control,
  name,
  label,
  hint,
}: FieldProps<T> & { hint?: ReactNode }) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <FormControlLabel
          sx={{ alignItems: 'flex-start', m: 0, gap: 0.75 }}
          control={
            <Switch
              size="small"
              checked={Boolean(field.value)}
              onChange={(e) => field.onChange(e.target.checked)}
              onBlur={field.onBlur}
            />
          }
          label={
            <Box>
              <Typography sx={{ fontSize: 13.5, fontWeight: 600 }}>{label}</Typography>
              {hint && (
                <Typography sx={{ fontSize: 12.5, color: 'text.secondary', lineHeight: 1.4 }}>
                  {hint}
                </Typography>
              )}
            </Box>
          }
        />
      )}
    />
  );
}

/** Imagen del formulario: guarda `{ url, file }` y el panel la sube al guardar. */
export function ImageInput<T extends FieldValues>({
  control,
  name,
  label,
  hint,
}: FieldProps<T> & { hint: string }) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <ImageField
          title={label}
          hint={hint}
          value={field.value as ImageValue}
          onChange={field.onChange}
        />
      )}
    />
  );
}
