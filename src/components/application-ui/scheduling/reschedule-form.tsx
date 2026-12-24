'use client';

import {
  kitButton,
  panelDivider,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { RescheduleAppointmentPayload } from '@/services/scheduling.service';
import { zodResolver } from '@hookform/resolvers/zod';
import { Box, Button, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import {
  dateInputValue,
  formatTime,
  meridiemOf,
  timeInputValue,
  withMeridiem,
  type Meridiem,
} from './agenda-dates';
import type { AgendaItem } from './agenda-model';

const schema = z.object({
  date: z.string().min(1, 'Elige la nueva fecha'),
  time: z.string().min(1, 'Elige la nueva hora'),
});

type FormValues = { date: string; time: string };

type Props = {
  item: AgendaItem;
  /** Si falla, el aviso lo da la mutación y el formulario queda abierto para reintentar. */
  onSubmit: (data: RescheduleAppointmentPayload) => Promise<unknown>;
  onDone: () => void;
};

/** Nueva fecha y hora de una cita. Arranca con las que tiene hoy. */
export default function RescheduleForm({ item, onSubmit, onDone }: Props) {
  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      date: dateInputValue(item.scheduledAt || item.date),
      time: timeInputValue(item.scheduledAt, item.time),
    },
  });
  const time = useWatch({ control, name: 'time' });
  const { ref: dateRef, ...dateField } = register('date');
  const { ref: timeRef, ...timeField } = register('time');

  const submit = async ({ date, time: newTime }: FormValues) => {
    try {
      await onSubmit({ date, time: newTime, scheduledAt: `${date}T${newTime}:00` });
      onDone();
    } catch {
      // El error ya salió como aviso; acá sólo se evita cerrar el formulario.
    }
  };

  return (
    <Box
      component="form"
      onSubmit={handleSubmit(submit)}
      sx={{
        px: 2.25,
        py: 2,
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
        borderTop: (theme) => `1px solid ${panelDivider(theme)}`,
      }}
    >
      <Typography
        component="h3"
        sx={{ m: 0, fontSize: 14.5, fontWeight: 700 }}
      >
        Cambiar fecha y hora
      </Typography>

      <TextField
        type="date"
        label="Nueva fecha"
        fullWidth
        autoFocus
        InputLabelProps={{ shrink: true }}
        inputRef={dateRef}
        {...dateField}
        error={Boolean(errors.date)}
        helperText={errors.date?.message}
      />

      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        gap={1.5}
      >
        <TextField
          type="time"
          label="Nueva hora"
          fullWidth
          InputLabelProps={{ shrink: true }}
          inputRef={timeRef}
          {...timeField}
          error={Boolean(errors.time)}
          helperText={errors.time?.message ?? (time ? `Queda a las ${formatTime(time)}` : ' ')}
        />
        {/* No es otro dato: es la misma hora, para quien el navegador le muestra 24 h. */}
        <TextField
          select
          label="Mañana o tarde"
          value={meridiemOf(time)}
          disabled={!time}
          onChange={(e) =>
            setValue('time', withMeridiem(time, e.target.value as Meridiem), {
              shouldValidate: true,
            })
          }
          sx={{ minWidth: { xs: '100%', sm: 170 } }}
        >
          <MenuItem value="AM">AM (mañana)</MenuItem>
          <MenuItem value="PM">PM (tarde o noche)</MenuItem>
        </TextField>
      </Stack>

      <Stack
        direction="row"
        flexWrap="wrap"
        gap={1}
      >
        <Button
          onClick={onDone}
          disabled={isSubmitting}
          sx={{ ...kitButton.outline, flex: '1 1 140px' }}
        >
          No cambiar
        </Button>
        <Button
          type="submit"
          disabled={isSubmitting}
          sx={{ ...kitButton.primary, flex: '1 1 140px' }}
        >
          {isSubmitting ? 'Guardando…' : 'Guardar nueva fecha'}
        </Button>
      </Stack>
    </Box>
  );
}
