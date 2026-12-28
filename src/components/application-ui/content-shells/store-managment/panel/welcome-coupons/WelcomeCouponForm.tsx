'use client';

import { Stack } from '@mui/material';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import dayjs from 'dayjs';
import 'dayjs/locale/es';
import { useId, type FormEventHandler } from 'react';
import { Controller, type Control } from 'react-hook-form';
import { PanelCard } from '../../panel-kit';
import { ImageInput, TextInput } from '../rewards/form-fields';
import { CardTitle, FieldsGrid, FormField, inputSx } from '../rewards/form-kit';
import type { WelcomeCouponFormValues } from './constants';

function DateInput({
  name,
  label,
  control,
}: {
  name: 'validFrom' | 'validUntil';
  label: string;
  control: Control<WelcomeCouponFormValues>;
}) {
  const id = useId();
  return (
    <FormField
      label={label}
      htmlFor={id}
    >
      <Controller
        name={name}
        control={control}
        render={({ field, fieldState }) => (
          <DatePicker
            value={field.value ? dayjs(field.value) : null}
            // Una fecha a medio escribir no es válida todavía: no se guarda hasta que lo sea.
            onChange={(next) => field.onChange(next?.isValid() ? next.toISOString() : '')}
            slotProps={{
              textField: {
                id,
                fullWidth: true,
                size: 'small',
                sx: inputSx,
                onBlur: field.onBlur,
                error: !!fieldState.error,
                helperText: fieldState.error?.message,
              },
            }}
          />
        )}
      />
    </FormField>
  );
}

interface Props {
  /** `id` del formulario: el botón de guardar vive fuera, en la barra de abajo. */
  formId: string;
  control: Control<WelcomeCouponFormValues>;
  onSubmit: FormEventHandler<HTMLFormElement>;
}

/** Tarjeta "El cupón": lo que dice el cupón y la imagen que lo acompaña. */
export default function WelcomeCouponForm({ formId, control, onSubmit }: Props) {
  return (
    <LocalizationProvider
      dateAdapter={AdapterDayjs}
      adapterLocale="es"
    >
      <PanelCard
        component="form"
        id={formId}
        onSubmit={onSubmit}
        noValidate
        sx={{ flex: '999 1 520px', minWidth: 0, p: 2.25 }}
      >
        <Stack gap={1.75}>
          <CardTitle>El cupón</CardTitle>
          <FieldsGrid min={220}>
            <TextInput
              control={control}
              name="title"
              label="Título"
              placeholder="Descuento de bienvenida"
            />
            <TextInput
              control={control}
              name="discountPercentage"
              label="Descuento (%)"
              placeholder="10"
            />
            <TextInput
              control={control}
              name="minPurchaseAmount"
              label="Compra mínima ($)"
              placeholder="80"
            />
            <DateInput
              control={control}
              name="validFrom"
              label="Válido desde"
            />
            <DateInput
              control={control}
              name="validUntil"
              label="Válido hasta"
            />
            <TextInput
              control={control}
              name="terms"
              label="Letra chica"
              placeholder="Un cupón por cliente."
            />
          </FieldsGrid>
          <TextInput
            control={control}
            name="welcomeMessage"
            label="Mensaje que recibe el cliente"
            placeholder="Gracias por suscribirte. Muestra este cupón en la caja."
            rows={3}
          />
          <ImageInput
            control={control}
            name="image"
            label="Imagen del cupón"
            hint="JPG o PNG. Va en el mensaje."
          />
        </Stack>
      </PanelCard>
    </LocalizationProvider>
  );
}
