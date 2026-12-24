'use client';

import { kitButton } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useForm, useWatch, type Control } from 'react-hook-form';
import { z } from 'zod';
import { formatSlotRange, hasPassed } from './agenda-dates';

const schema = z
  .object({
    date: z.string().min(1, 'Elige el día'),
    time: z.string().min(1, 'Elige la hora'),
  })
  .refine(({ date, time }) => !hasPassed(date, time), {
    path: ['date'],
    message: 'Ese día ya pasó. Elige hoy o un día más adelante.',
  });

// A mano y no con `z.infer`: sin `strict` zod infiere los dos campos como opcionales.
export type SlotFormValues = { date: string; time: string };

/** Observa la hora acá abajo para que escribirla no repinte el diálogo entero. */
function SlotRange({ control }: { control: Control<SlotFormValues> }) {
  const time = useWatch({ control, name: 'time' });
  return (
    <Typography sx={{ fontSize: 13, color: 'text.secondary', minHeight: 20 }}>
      {time ? `Quedas disponible de ${formatSlotRange(time)}.` : ''}
    </Typography>
  );
}

type Props = {
  /** Día y hora con los que abre (lo que se tocó en el calendario, por ejemplo). */
  defaults: SlotFormValues;
  saving: boolean;
  onSubmit: (values: SlotFormValues) => void;
  onClose: () => void;
};

/** Se monta sólo mientras está abierto: cada vez arranca con el día y la hora que recibe. */
export default function SlotDialog({ defaults, saving, onSubmit, onClose }: Props) {
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<SlotFormValues>({ resolver: zodResolver(schema), defaultValues: defaults });
  const { ref: dateRef, ...dateField } = register('date');
  const { ref: timeRef, ...timeField } = register('time');

  return (
    <Dialog
      open
      onClose={saving ? undefined : onClose}
      maxWidth="xs"
      fullWidth
      PaperProps={{ component: 'form', onSubmit: handleSubmit(onSubmit) }}
    >
      <DialogTitle sx={{ fontSize: 16, fontWeight: 700 }}>Agregar un horario disponible</DialogTitle>
      <DialogContent>
        <Typography sx={{ mb: 2.5, fontSize: 13.5, color: 'text.secondary' }}>
          Elige el día y la hora en que puedes atender a una tienda. Cada horario dura una hora.
        </Typography>
        <Stack gap={2}>
          <TextField
            type="date"
            label="Día"
            fullWidth
            InputLabelProps={{ shrink: true }}
            inputRef={dateRef}
            {...dateField}
            error={Boolean(errors.date)}
            helperText={errors.date?.message}
          />
          <TextField
            type="time"
            label="Hora de inicio"
            fullWidth
            InputLabelProps={{ shrink: true }}
            inputRef={timeRef}
            {...timeField}
            error={Boolean(errors.time)}
            helperText={errors.time?.message}
          />
          <SlotRange control={control} />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button
          onClick={onClose}
          disabled={saving}
          sx={kitButton.outline}
        >
          Cancelar
        </Button>
        <Button
          type="submit"
          disabled={saving}
          sx={kitButton.primary}
        >
          {saving ? 'Guardando…' : 'Agregar horario'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
