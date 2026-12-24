'use client';

import type { Store } from '@/services/store.service';
import CalendarMonthOutlined from '@mui/icons-material/CalendarMonthOutlined';
import {
  Button,
  CircularProgress,
  IconButton,
  InputAdornment,
  MenuItem,
  Stack,
  Switch,
  TextField,
  Typography,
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
import { cardButton, InfoRow, useRowLabel } from './profile-card';
import type { ProfileFormValues } from './profile-form';

export type ProfileFieldName = FieldPath<ProfileFormValues>;

/** Los botones de cabecera de una tarjeta editable. Los arma el formulario. */
export interface CardActionsProps {
  editing: boolean;
  /** Hay otra tarjeta abierta: comparten formulario, así que va de a una. */
  locked: boolean;
  saving: boolean;
  onEdit: () => void;
  onCancel: () => void;
  onSave: () => void;
}

/** Lo que recibe cada tarjeta editable del perfil. */
export interface SectionProps {
  /** Lo guardado, ya con los valores por defecto: es lo que se lee fuera de edición. */
  saved: ProfileFormValues;
  /** Esta tarjeta está abierta. Lo decide el formulario, no la tarjeta. */
  editing: boolean;
  /** Editar, o Guardar/Cancelar. */
  actions: CardActionsProps;
}

export type StoreSectionProps = SectionProps & { store: Store };

/* ── Fila de la ficha: se lee, y cuando la tarjeta abre se escribe ─────────
   La misma fila en los dos modos: el dato no cambia de lugar al entrar a editar. */
export function DataRow({
  editing,
  label,
  help,
  value,
  empty,
  mono,
  input,
  children,
}: {
  editing: boolean;
  label: string;
  help?: string;
  value?: React.ReactNode;
  empty?: string;
  mono?: boolean;
  /** El campo que aparece al editar. */
  input: React.ReactNode;
  /** Lectura con forma propia (un estado, una miniatura, un enlace). */
  children?: React.ReactNode;
}) {
  if (editing)
    return (
      <InfoRow
        label={label}
        help={help}
        wide
      >
        {input}
      </InfoRow>
    );
  return (
    <InfoRow
      label={label}
      help={help}
      value={value}
      empty={empty}
      mono={mono}
    >
      {children}
    </InfoRow>
  );
}

const inputSx = (mono?: boolean, hideNativePicker?: boolean) => ({
  fontSize: 13.5,
  bgcolor: 'background.paper',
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
  min,
  ariaLabel,
  showCalendarIcon,
}: {
  name: ProfileFieldName;
  placeholder?: string;
  type?: string;
  mono?: boolean;
  /** Mínimo de un campo numérico. */
  min?: number;
  /** Por defecto, la etiqueta de la fila. */
  ariaLabel?: string;
  showCalendarIcon?: boolean;
}) {
  const { register } = useFormContext<ProfileFormValues>();
  const { errors } = useFormState<ProfileFormValues>({ name });
  const inputEl = React.useRef<HTMLInputElement | null>(null);
  const rowLabel = useRowLabel();
  const { ref, ...field } = register(name);
  const error = get(errors, name)?.message as string | undefined;
  const label = ariaLabel ?? rowLabel;

  return (
    <TextField
      size="small"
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
      inputProps={{ 'aria-label': label, min }}
      InputProps={{
        endAdornment: showCalendarIcon ? (
          <InputAdornment position="end">
            <IconButton
              size="small"
              edge="end"
              aria-label={`Abrir calendario${label ? `: ${label}` : ''}`}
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
        sx: inputSx(mono, showCalendarIcon),
      }}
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
  const rowLabel = useRowLabel();
  return (
    <Controller
      name={name}
      control={control}
      render={({ field: { ref, value, ...field } }) => (
        <TextField
          size="small"
          fullWidth
          select
          inputRef={ref}
          value={value ?? ''}
          {...field}
          inputProps={{ 'aria-label': rowLabel }}
          InputProps={{ sx: inputSx() }}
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

/** Interruptor de un sí/no del formulario; se llama como su fila y dice en qué quedó. */
export function SwitchCell({
  name,
  on = 'Sí',
  off = 'No',
}: {
  name: 'circularss' | 'campaignShortCode';
  on?: string;
  off?: string;
}) {
  const { field } = useController<ProfileFormValues, typeof name>({ name });
  const label = useRowLabel();
  const checked = Boolean(field.value);
  return (
    <Stack
      direction="row"
      alignItems="center"
      justifyContent="flex-end"
      gap={0.75}
    >
      <Typography sx={{ fontSize: 13.5, fontWeight: 600 }}>{checked ? on : off}</Typography>
      <Switch
        size="small"
        checked={checked}
        onChange={(_, value) => field.onChange(value)}
        onBlur={field.onBlur}
        inputRef={field.ref}
        inputProps={{ 'aria-label': label }}
      />
    </Stack>
  );
}

/**
 * Botones de cabecera de una tarjeta: su acción (por defecto "Editar") y, con la
 * tarjeta abierta, Cancelar y Guardar. `children` son acciones propias de la
 * tarjeta ("Agregar contacto", "Subir PDF") que van junto a la de editar.
 */
export function CardActions({
  editing,
  locked,
  saving,
  onEdit,
  onCancel,
  onSave,
  editLabel = 'Editar',
  showEdit = true,
  children,
}: CardActionsProps & {
  editLabel?: string;
  /** `false` cuando la acción propia de la tarjeta ya es la forma de abrirla. */
  showEdit?: boolean;
  children?: React.ReactNode;
}) {
  if (!editing)
    return (
      <Stack
        direction="row"
        flexWrap="wrap"
        useFlexGap
        gap={0.75}
      >
        {showEdit && (
          <Button
            onClick={onEdit}
            disabled={locked}
            sx={cardButton.outline}
          >
            {editLabel}
          </Button>
        )}
        {children}
      </Stack>
    );

  return (
    <Stack
      direction="row"
      gap={0.75}
    >
      <Button
        onClick={onCancel}
        disabled={saving}
        sx={cardButton.outline}
      >
        Cancelar
      </Button>
      <Button
        onClick={onSave}
        disabled={saving}
        startIcon={
          saving ? (
            <CircularProgress
              size={13}
              color="inherit"
            />
          ) : undefined
        }
        sx={cardButton.primary}
      >
        Guardar
      </Button>
    </Stack>
  );
}
