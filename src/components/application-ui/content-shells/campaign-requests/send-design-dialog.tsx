'use client';

import { kitButton } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { zodResolver } from '@hookform/resolvers/zod';
import { Box, Button, TextField } from '@mui/material';
import { useForm, useWatch, type Control } from 'react-hook-form';
import { z } from 'zod';
import DialogFrame from './dialog-frame';

// Sólo se exige que haya algo escrito: es la única regla que tenía este envío.
const schema = z.object({ imageUrl: z.string().min(1, 'Pega el enlace de la imagen') });

type FormValues = z.infer<typeof schema>;

/** Cómo se ve la imagen del enlace pegado, para revisarla antes de enviarla. */
function ImagePreview({ control }: { control: Control<FormValues> }) {
  const imageUrl = useWatch({ control, name: 'imageUrl' });
  if (!imageUrl) return null;
  return (
    <Box
      component="img"
      src={imageUrl}
      alt="Así se ve el diseño"
      sx={{
        display: 'block',
        width: '100%',
        maxHeight: 260,
        objectFit: 'contain',
        borderRadius: '12px',
        border: '1px solid',
        borderColor: 'divider',
      }}
    />
  );
}

type Props = {
  storeName: string;
  /** Se está enviando: los botones se apagan y el diálogo no se puede cerrar. */
  sending: boolean;
  onSubmit: (imageUrl: string) => void;
  onClose: () => void;
};

/** Enviar un diseño a la tienda: se pega el enlace de la imagen y sale por WhatsApp. */
export default function SendDesignDialog({ storeName, sending, onSubmit, onClose }: Props) {
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { imageUrl: '' },
  });
  const { ref, ...field } = register('imageUrl');

  return (
    <DialogFrame
      title="Enviar diseño a la tienda"
      hint={`Al enviarlo, ${storeName} lo recibe por WhatsApp y contesta si lo aprueba o si quiere cambios.`}
      busy={sending}
      onClose={onClose}
      onSubmit={handleSubmit(({ imageUrl }) => onSubmit(imageUrl))}
      actions={
        <>
          <Button
            onClick={onClose}
            disabled={sending}
            sx={kitButton.outline}
          >
            No enviar
          </Button>
          <Button
            type="submit"
            disabled={sending}
            sx={kitButton.primary}
          >
            {sending ? 'Enviando…' : 'Enviar a la tienda'}
          </Button>
        </>
      }
    >
      <Box sx={{ p: 2.25, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <TextField
          label="Enlace de la imagen"
          placeholder="https://res.cloudinary.com/…"
          fullWidth
          autoFocus
          multiline
          minRows={2}
          InputLabelProps={{ shrink: true }}
          inputRef={ref}
          {...field}
          error={Boolean(errors.imageUrl)}
          helperText={
            errors.imageUrl?.message ?? 'Sube la imagen a Cloudinary y pega aquí su enlace público.'
          }
        />
        <ImagePreview control={control} />
      </Box>
    </DialogFrame>
  );
}
