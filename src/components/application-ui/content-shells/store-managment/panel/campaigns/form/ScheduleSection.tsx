'use client';

import { Chip, Stack } from '@mui/material';
import { DateTimePicker } from '@mui/x-date-pickers';
import { Controller, useFormContext } from 'react-hook-form';
import FormSection from './FormSection';
import { nyDateAt, nyTime } from './nyTime';
import type { CampaignFormInputs } from './types';

/**
 * Atajos de las horas que más se usan, en hora de Nueva York como el listado. El que ya
 * pasó ("Hoy 5:00 pm" a las 6) se apaga: tocarlo dejaba una fecha inválida.
 */
const SHORTCUTS = [
  { label: 'En 10 min', at: () => new Date(Date.now() + 10 * 60_000) },
  { label: 'Hoy 5:00 pm NY', at: () => nyDateAt(17) },
  { label: 'Mañana 10:00 am NY', at: () => nyDateAt(10, 1) },
] as const;

const notPast = (v: Date | null) =>
  (!!v && new Date(v).getTime() > Date.now() - 60_000) ||
  'La fecha de envío ya pasó: elige una hora futura';

/** Paso 4: cuándo sale. La hora se elige en la del navegador y se muestra la de Nueva York. */
export default function ScheduleSection({ isEditing }: { isEditing: boolean }) {
  const { control, setValue } = useFormContext<CampaignFormInputs>();
  return (
    <FormSection
      step={4}
      title="Cuándo sale"
      hint="El listado y el envío usan la hora de Nueva York."
    >
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        alignItems={{ sm: 'flex-start' }}
        gap={1.5}
      >
        <Controller
          name="startDate"
          control={control}
          rules={{
            required: 'Elige la fecha y hora de envío',
            // Al editar se deja la fecha que tenga (puede ser una campaña ya enviada).
            validate: isEditing ? undefined : notPast,
          }}
          render={({ field, fieldState }) => (
            <DateTimePicker
              {...field}
              disablePast={!isEditing}
              label="Fecha y hora de envío"
              sx={{ width: { xs: '100%', sm: 280 }, flexShrink: 0 }}
              slotProps={{
                textField: {
                  error: !!fieldState.error,
                  helperText:
                    fieldState.error?.message ||
                    (field.value ? `= ${nyTime(field.value)} hora de Nueva York` : ''),
                },
              }}
            />
          )}
        />
        <Stack
          direction="row"
          flexWrap="wrap"
          gap={1}
          sx={{ pt: { sm: 1.25 } }}
        >
          {SHORTCUTS.map(({ label, at }) => (
            <Chip
              key={label}
              label={label}
              variant="outlined"
              clickable
              disabled={at().getTime() <= Date.now()}
              onClick={() =>
                setValue('startDate', at(), { shouldDirty: true, shouldValidate: true })
              }
              sx={{ fontWeight: 600, height: { xs: 36, sm: 32 } }}
            />
          ))}
        </Stack>
      </Stack>
    </FormSection>
  );
}
