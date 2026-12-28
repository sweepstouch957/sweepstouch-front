'use client';

import { Box, Switch, TextField, Typography, useMediaQuery, type Theme } from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { MobileDatePicker } from '@mui/x-date-pickers/MobileDatePicker';
import { Controller, useFormContext } from 'react-hook-form';
import ChoiceCards from './choice-cards';
import { isEventType, OPTIN_TYPES, printsByDefault, type SweepstakeFormValues } from './form-model';
import Question, { inputSx, TwoColumns } from './question';

function DateField({ name, label, help }: { name: 'startDate' | 'endDate'; label: string; help: string }) {
  const { control } = useFormContext<SweepstakeFormValues>();
  const Picker = useMediaQuery((t: Theme) => t.breakpoints.down('sm')) ? MobileDatePicker : DatePicker;
  const id = `sorteo-${name}`;
  return (
    <Question
      label={label}
      help={help}
      htmlFor={id}
    >
      <Controller
        name={name}
        control={control}
        render={({ field, fieldState }) => (
          <Picker
            value={field.value ? new Date(field.value) : null}
            onChange={(date) =>
              field.onChange(date && !Number.isNaN(date.getTime()) ? date.toISOString() : null)
            }
            slotProps={{
              textField: {
                id,
                sx: inputSx,
                error: !!fieldState.error,
                helperText: fieldState.error?.message,
              },
            }}
          />
        )}
      />
    </Question>
  );
}

/** La tienda que se abre sólo para el evento: ahí caen los números que se registren. */
function EventStoreFields() {
  const { control, register, watch } = useFormContext<SweepstakeFormValues>();
  const create = watch('eventStore.create');
  // Al de directores sólo se le pide el nombre.
  const nameOnly = watch('optinType') === 'ceo';
  const text = (name: 'name' | 'address' | 'zipCode', label: string, placeholder: string) => {
    const { ref, ...field } = register(`eventStore.${name}`);
    const id = `evento-${name}`;
    return (
      <Question
        label={label}
        htmlFor={id}
      >
        <TextField
          id={id}
          placeholder={placeholder}
          inputRef={ref}
          {...field}
          sx={inputSx}
        />
      </Question>
    );
  };

  return (
    <Box sx={{ p: 2, borderRadius: '12px', border: '1px solid', borderColor: 'divider', display: 'grid', gap: 2 }}>
      <Controller
        name="eventStore.create"
        control={control}
        render={({ field }) => (
          <SwitchRow
            label="Abrir una tienda para este evento"
            help="Los números que se registren caen ahí. No recibe campañas ni facturas, y no sale en la lista de tiendas."
            checked={!!field.value}
            onChange={field.onChange}
          />
        )}
      />
      {create && (
        <TwoColumns>
          {text('name', 'Nombre de la tienda del evento', 'NSA Tradeshow 2026')}
          {!nameOnly && text('address', 'Lugar o dirección', 'Atlantic City Convention Center')}
          {!nameOnly && text('zipCode', 'Código postal', '08401')}
        </TwoColumns>
      )}
    </Box>
  );
}

/** Sí o no, con lo que significa al lado. */
export function SwitchRow({
  label,
  help,
  checked,
  onChange,
}: {
  label: string;
  help: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <Box
      component="label"
      sx={{ display: 'flex', alignItems: 'center', gap: 1.5, cursor: 'pointer' }}
    >
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography sx={{ fontSize: 13.5, fontWeight: 700 }}>{label}</Typography>
        <Typography sx={{ fontSize: 12.5, color: 'text.secondary', lineHeight: 1.5 }}>{help}</Typography>
      </Box>
      <Switch
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        inputProps={{ 'aria-label': label }}
      />
    </Box>
  );
}

/** Paso 1: nombre, fechas, ganadores y qué hace la tablet al registrar. */
export default function StepData({ mode }: { mode: 'create' | 'edit' }) {
  const { control, register, watch, getValues, setValue, formState } = useFormContext<SweepstakeFormValues>();
  const type = watch('optinType') || '';
  const { ref: nameRef, ...nameField } = register('name');
  const { ref: descriptionRef, ...descriptionField } = register('description');

  const changeType = (next: string) => {
    setValue('optinType', next, { shouldDirty: true });
    if (mode !== 'create') return;
    // Un sorteo de evento sin tienda propia no tiene dónde guardar los números.
    setValue('eventStore.create', isEventType(next));
    setValue('printTicket', printsByDefault(next));
    if (!getValues('eventStore.name')) setValue('eventStore.name', getValues('name') || '');
  };

  return (
    <>
      <Question
        label="Nombre del sorteo"
        help="Sale en el ticket, en la tablet y en los reportes."
        htmlFor="sorteo-nombre"
      >
        <TextField
          id="sorteo-nombre"
          placeholder="Ej.: Gana un televisor en enero"
          inputRef={nameRef}
          {...nameField}
          error={!!formState.errors.name}
          helperText={formState.errors.name?.message}
          sx={inputSx}
        />
      </Question>

      <TwoColumns>
        <DateField
          name="startDate"
          label="Empieza"
          help="Desde este día la gente puede participar."
        />
        <DateField
          name="endDate"
          label="Termina"
          help="Después de este día ya no se aceptan participantes."
        />
      </TwoColumns>

      <TwoColumns>
        <Question
          label="Cuántos ganadores"
          help="Personas que se llevan premio."
          htmlFor="sorteo-ganadores"
        >
          <Controller
            name="winnersCount"
            control={control}
            render={({ field, fieldState }) => (
              <TextField
                {...field}
                id="sorteo-ganadores"
                type="number"
                onChange={(e) => field.onChange(e.target.value === '' ? '' : Number(e.target.value))}
                inputProps={{ min: 1, step: 1 }}
                error={!!fieldState.error}
                helperText={fieldState.error?.message}
                sx={inputSx}
              />
            )}
          />
        </Question>
        <Question
          label="Descripción corta"
          help="Una frase para que el equipo sepa de qué trata."
          htmlFor="sorteo-descripcion"
          optional
        >
          <TextField
            id="sorteo-descripcion"
            multiline
            inputRef={descriptionRef}
            {...descriptionField}
            sx={inputSx}
          />
        </Question>
      </TwoColumns>

      <Question
        label="Tipo de sorteo"
        help="Decide qué pregunta la tablet cuando alguien deja su número. Casi siempre es «Sorteo de tienda»."
      >
        <ChoiceCards
          ariaLabel="Tipo de sorteo"
          value={type}
          onChange={changeType}
          options={OPTIN_TYPES}
        />
      </Question>

      {mode === 'create' && isEventType(type) && <EventStoreFields />}
    </>
  );
}
