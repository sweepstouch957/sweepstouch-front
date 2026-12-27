'use client';

import {
  kitButton,
  PageHeader,
  PanelCard,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { useAuth } from '@/hooks/use-auth';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Box, Button, InputAdornment, Stack, TextField } from '@mui/material';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm, type FieldError, type UseFormRegister } from 'react-hook-form';
import { PRIZE_DEFAULTS, prizeSchema, type PrizeFormValues } from './prize-form';
import PrizeImageGenerator from './prize-image-generator';
import PrizePhotoField, { type PrizePhoto } from './prize-photo-field';
import { useCreatePrize } from './use-create-prize';

/** Campo de texto conectado al formulario: abajo explica para qué es, o qué falta. */
function PrizeTextField({
  name,
  register,
  error,
  help,
  ...props
}: {
  name: keyof PrizeFormValues;
  register: UseFormRegister<PrizeFormValues>;
  error?: FieldError;
  help: string;
} & Omit<React.ComponentProps<typeof TextField>, 'name' | 'error'>) {
  const { ref, ...field } = register(name);
  return (
    <TextField
      fullWidth
      error={Boolean(error)}
      helperText={error?.message ?? help}
      inputRef={ref}
      {...props}
      {...field}
    />
  );
}

/** Pantalla «Nuevo premio». Sólo la usan los administradores. */
export default function PrizeCreate() {
  const { user } = useAuth();
  const { back } = useRouter();
  const [photo, setPhoto] = useState<PrizePhoto | null>(null);
  const create = useCreatePrize();
  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<PrizeFormValues>({
    resolver: zodResolver(prizeSchema),
    defaultValues: PRIZE_DEFAULTS,
  });

  if (user && user.role !== 'admin') {
    return <Alert severity="error">No tienes permiso para crear premios.</Alert>;
  }

  return (
    <Stack gap={2}>
      <PageHeader
        eyebrow="Sorteos"
        title="Nuevo premio"
        description="Regístralo una vez y luego podrás elegirlo en cualquier sorteo."
      />

      <Box
        component="form"
        noValidate
        onSubmit={handleSubmit((values) => create.mutate({ values, photo: photo?.file ?? null }))}
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 3fr) minmax(0, 2fr)' },
          alignItems: 'start',
          gap: 2,
        }}
      >
        <PanelCard aria-label="Datos del premio">
          <Stack
            gap={2.25}
            sx={{ p: 2.25 }}
          >
            <PrizeTextField
              name="name"
              register={register}
              error={errors.name}
              label="Nombre del premio"
              help="Con este nombre lo encuentras al crear un sorteo. Por ejemplo: Televisor de 55 pulgadas."
            />
            <PrizeTextField
              name="description"
              register={register}
              label="Descripción (opcional)"
              help="Qué es el premio, en una o dos frases."
              multiline
              minRows={2}
            />
            <PrizeTextField
              name="value"
              register={register}
              error={errors.value}
              label="Valor en dólares (opcional)"
              help="Cuánto cuesta, más o menos. Sólo el número."
              type="number"
              inputProps={{ min: 0, step: '0.01', inputMode: 'decimal' }}
              InputProps={{ startAdornment: <InputAdornment position="start">$</InputAdornment> }}
            />
            <PrizeTextField
              name="details"
              register={register}
              label="Detalles (opcional)"
              help="Lo que convenga aclarar: color, tamaño o cómo se entrega."
              multiline
              minRows={2}
            />
          </Stack>
        </PanelCard>

        <Stack gap={2}>
          <PanelCard
            aria-label="Foto del premio"
            sx={{ p: 2.25 }}
          >
            <PrizePhotoField
              photo={photo}
              onChange={setPhoto}
            />
          </PanelCard>
          <PrizeImageGenerator getValues={getValues} />
        </Stack>

        <Box sx={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
          <Button
            onClick={() => back()}
            sx={kitButton.outline}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            disabled={create.isPending}
            sx={kitButton.primary}
          >
            {create.isPending ? 'Guardando…' : 'Crear premio'}
          </Button>
        </Box>
      </Box>
    </Stack>
  );
}
