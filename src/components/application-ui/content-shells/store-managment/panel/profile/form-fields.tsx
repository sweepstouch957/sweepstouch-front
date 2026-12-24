'use client';

import type { Store } from '@/services/store.service';
import CalendarMonthOutlined from '@mui/icons-material/CalendarMonthOutlined';
import SaveRounded from '@mui/icons-material/SaveRounded';
import {
  Button,
  CircularProgress,
  IconButton,
  InputAdornment,
  MenuItem,
  Stack,
  TextField,
} from '@mui/material';
import React from 'react';
import {
  Controller,
  get,
  useController,
  useFormContext,
  useFormState,
  type FieldPath,
} from 'react-hook-form';
import { Field } from '../../panel-kit';
import type { ProfileFormValues } from './profile-form';

export type ProfileFieldName = FieldPath<ProfileFormValues>;

/** Lo que recibe cada tarjeta editable del perfil. */
export interface SectionProps {
  /** Lo guardado, ya con los valores por defecto: es lo que se lee fuera de edición. */
  saved: ProfileFormValues;
  /** Esta tarjeta está abierta. Lo decide el formulario, no la tarjeta. */
  editing: boolean;
  /** Editar, o Guardar/Cancelar: lo arma el formulario. */
  action: React.ReactNode;
}

export type StoreSectionProps = SectionProps & { store: Store };

/* ── Campo de la ficha: se lee, y cuando la sección abre se escribe ────────
   La misma celda en los dos modos. Reemplazarla por un formulario aparte
   movía todo de lugar al entrar a editar y había que volver a buscar el dato. */
export function DataField({
  editing,
  label,
  value,
  empty,
  mono,
  span,
  input,
}: {
  editing: boolean;
  label: string;
  value?: React.ReactNode;
  empty?: string;
  mono?: boolean;
  span?: number;
  input: React.ReactNode;
}) {
  if (!editing)
    return (
      <Field
        label={label}
        value={value}
        empty={empty}
        mono={mono}
        span={span}
      />
    );
  return (
    <Field
      label={label}
      span={span}
    >
      {input}
    </Field>
  );
}

/** Input sin caja: dentro de la rejilla, el borde de la celda ya encuadra. */
const cellInputSx = (mono?: boolean, hideNativePicker?: boolean) => ({
  fontSize: 14,
  fontWeight: 650,
  ...(hideNativePicker ? { '& input::-webkit-calendar-picker-indicator': { display: 'none' } } : {}),
  ...(mono ? { fontFamily: 'ui-monospace, Menlo, monospace' } : {}),
});

/**
 * Texto o fecha registrado en el formulario. No controlado: escribir no repinta
 * nada, y un valor a medias ("-73.") se queda como se escribió.
 */
export function TextCell({
  name,
  placeholder,
  type,
  mono,
  ariaLabel,
  showCalendarIcon,
}: {
  name: ProfileFieldName;
  placeholder?: string;
  type?: string;
  mono?: boolean;
  ariaLabel?: string;
  showCalendarIcon?: boolean;
}) {
  const { register } = useFormContext<ProfileFormValues>();
  const { errors } = useFormState<ProfileFormValues>({ name });
  const inputEl = React.useRef<HTMLInputElement | null>(null);
  const { ref, ...field } = register(name);
  const error = get(errors, name)?.message as string | undefined;

  return (
    <TextField
      variant="standard"
      fullWidth
      type={type}
      placeholder={placeholder}
      inputRef={(el: HTMLInputElement | null) => {
        ref(el);
        inputEl.current = el;
      }}
      {...field}
      error={Boolean(error)}
      helperText={error}
      inputProps={{ 'aria-label': ariaLabel }}
      InputProps={{
        endAdornment: showCalendarIcon ? (
          <InputAdornment position="end">
            <IconButton
              size="small"
              aria-label={`Abrir calendario${ariaLabel ? `: ${ariaLabel}` : ''}`}
              onClick={() => {
                const input = inputEl.current;
                if (input?.showPicker) input.showPicker();
                else input?.focus();
              }}
            >
              <CalendarMonthOutlined fontSize="small" />
            </IconButton>
          </InputAdornment>
        ) : undefined,
        sx: cellInputSx(mono, showCalendarIcon),
      }}
    />
  );
}

/**
 * Texto controlado, para un campo que se escribe en dos sitios a la vez (el
 * nombre: en la portada y en Identidad). Cada copia sigue a la otra.
 */
export function ControlledTextCell({
  name,
  placeholder,
}: {
  name: ProfileFieldName;
  placeholder?: string;
}) {
  const { field, fieldState } = useController<ProfileFormValues>({ name });
  return (
    <TextField
      variant="standard"
      fullWidth
      placeholder={placeholder}
      name={field.name}
      inputRef={field.ref}
      value={(field.value as string) ?? ''}
      onChange={field.onChange}
      onBlur={field.onBlur}
      error={Boolean(fieldState.error)}
      helperText={fieldState.error?.message}
      InputProps={{ sx: cellInputSx() }}
    />
  );
}

/** Lista desplegable de la ficha: `options` es valor → etiqueta. */
export function SelectCell({
  name,
  options,
}: {
  name: ProfileFieldName;
  options: Record<string, string>;
}) {
  const { control } = useFormContext<ProfileFormValues>();
  return (
    <Controller
      name={name}
      control={control}
      render={({ field: { ref, value, ...field } }) => (
        <TextField
          variant="standard"
          fullWidth
          select
          inputRef={ref}
          value={value ?? ''}
          {...field}
          InputProps={{ sx: cellInputSx() }}
        >
          {Object.entries(options).map(([optionValue, label]) => (
            <MenuItem
              key={optionValue}
              value={optionValue}
            >
              {label}
            </MenuItem>
          ))}
        </TextField>
      )}
    />
  );
}

const sectionButtonSx = {
  height: 29,
  px: 1.5,
  borderRadius: '9px',
  textTransform: 'none' as const,
  fontWeight: 700,
  fontSize: 12,
};

/** Editar, o Guardar/Cancelar cuando la sección está abierta. */
export function SectionActions({
  editing,
  locked,
  saving,
  onEdit,
  onCancel,
  onSave,
}: {
  editing: boolean;
  /** Hay otra sección abierta: comparten formulario, así que va de a una. */
  locked: boolean;
  saving: boolean;
  onEdit: () => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  if (!editing)
    return (
      <Button
        size="small"
        variant="outlined"
        onClick={onEdit}
        disabled={locked}
        sx={{ ...sectionButtonSx, color: 'text.secondary', borderColor: 'divider' }}
      >
        Editar
      </Button>
    );

  return (
    <Stack
      direction="row"
      gap={0.75}
    >
      <Button
        size="small"
        onClick={onCancel}
        disabled={saving}
        sx={{ ...sectionButtonSx, color: 'text.secondary' }}
      >
        Cancelar
      </Button>
      <Button
        size="small"
        variant="contained"
        disableElevation
        onClick={onSave}
        disabled={saving}
        startIcon={
          saving ? (
            <CircularProgress
              size={13}
              color="inherit"
            />
          ) : (
            <SaveRounded sx={{ fontSize: 16 }} />
          )
        }
        sx={sectionButtonSx}
      >
        Guardar
      </Button>
    </Stack>
  );
}
