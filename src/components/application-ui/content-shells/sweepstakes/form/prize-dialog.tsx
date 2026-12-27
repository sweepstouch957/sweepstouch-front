'use client';

import { prizesClient, type Prize } from '@/services/sweepstakes.service';
import { uploadCampaignImage } from '@/services/upload.service';
import { zodResolver } from '@hookform/resolvers/zod';
import { Box, Button, Dialog, DialogContent, InputAdornment, TextField, Typography } from '@mui/material';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { z } from 'zod';
import { kitButton, PANEL } from '../../store-managment/panel-kit';
import ImageField from './image-field';
import Question, { inputSx } from './question';

const schema = z.object({
  name: z.string().trim().min(1, 'Escribe el nombre del premio'),
  description: z.string(),
  value: z.string(),
  image: z.any(),
});
type Values = { name: string; description: string; value: string; image?: File };

/** Premio nuevo sin salir del sorteo: al crearlo queda elegido. Se monta sólo abierto. */
export default function PrizeDialog({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (prize: Prize) => void;
}) {
  const queryClient = useQueryClient();
  const { register, handleSubmit, watch, setValue, formState } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', description: '', value: '', image: undefined },
  });
  const { ref: nameRef, ...nameField } = register('name');
  const { ref: descriptionRef, ...descriptionField } = register('description');
  const { ref: valueRef, ...valueField } = register('value');

  const create = useMutation({
    mutationFn: async ({ image, value, ...rest }: Values) => {
      const url = image ? (await uploadCampaignImage(image, 'prizes')).url : '';
      return prizesClient.createPrize({ ...rest, value: value ? Number(value) : undefined, image: url });
    },
    onSuccess: async (prize) => {
      await queryClient.refetchQueries({ queryKey: ['prizes'] });
      toast.success('Premio creado y elegido');
      onCreated(prize);
      onClose();
    },
    onError: () => toast.error('No se pudo crear el premio. Inténtalo otra vez.'),
  });

  return (
    <Dialog
      open
      fullWidth
      maxWidth="xs"
      onClose={create.isPending ? undefined : onClose}
      aria-labelledby="premio-nuevo"
      PaperProps={{ sx: { borderRadius: `${PANEL.radiusCard}px`, backgroundImage: 'none' } }}
    >
      <DialogContent>
        <Box
          component="form"
          noValidate
          onSubmit={(e: React.FormEvent) => {
            // El diálogo vive dentro del formulario del sorteo: sin esto también lo enviaría.
            e.stopPropagation();
            void handleSubmit((values) => create.mutate(values))(e);
          }}
          sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
        >
          <Typography
            id="premio-nuevo"
            component="h2"
            sx={{ m: 0, fontSize: 16, fontWeight: 700 }}
          >
            Premio nuevo
          </Typography>
          <Question
            label="Nombre del premio"
            help="Como lo va a leer el cliente."
            htmlFor="premio-nombre"
          >
            <TextField
              id="premio-nombre"
              autoFocus
              placeholder="Ej.: Televisor de 55 pulgadas"
              inputRef={nameRef}
              {...nameField}
              error={!!formState.errors.name}
              helperText={formState.errors.name?.message}
              sx={inputSx}
            />
          </Question>
          <Question
            label="Descripción"
            help="Marca, tamaño o cualquier detalle."
            htmlFor="premio-descripcion"
            optional
          >
            <TextField
              id="premio-descripcion"
              multiline
              minRows={2}
              inputRef={descriptionRef}
              {...descriptionField}
              sx={inputSx}
            />
          </Question>
          <Question
            label="Cuánto vale"
            help="Un aproximado en dólares."
            htmlFor="premio-valor"
            optional
          >
            <TextField
              id="premio-valor"
              type="number"
              inputRef={valueRef}
              {...valueField}
              InputProps={{ startAdornment: <InputAdornment position="start">$</InputAdornment> }}
              sx={inputSx}
            />
          </Question>
          <Question
            label="Foto del premio"
            optional
          >
            <ImageField
              label="Foto del premio"
              image={watch('image')}
              ratio={4 / 3}
              onFile={(file) => setValue('image', file)}
              onClear={() => setValue('image', undefined)}
            />
          </Question>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            <Button
              onClick={onClose}
              disabled={create.isPending}
              sx={{ ...kitButton.outline, flex: '1 1 120px' }}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={create.isPending}
              sx={{ ...kitButton.primary, flex: '1 1 120px' }}
            >
              {create.isPending ? 'Creando…' : 'Crear premio'}
            </Button>
          </Box>
        </Box>
      </DialogContent>
    </Dialog>
  );
}
