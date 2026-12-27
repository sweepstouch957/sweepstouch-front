'use client';

import { kitButton } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import CardGiftcardRoundedIcon from '@mui/icons-material/CardGiftcardRounded';
import { alpha, Box, Button, Typography } from '@mui/material';
import { useDropzone, type DropzoneOptions } from 'react-dropzone';
import toast from 'react-hot-toast';

const ACCEPTED: DropzoneOptions['accept'] = { 'image/*': ['.jpeg', '.jpg', '.png'] };

/** El archivo elegido y su vista previa local (`blob:`). */
export type PrizePhoto = { file: File; url: string };

/** Foto del premio: se arrastra o se elige, y se ve antes de guardar. */
export default function PrizePhotoField({
  photo,
  onChange,
}: {
  photo: PrizePhoto | null;
  onChange: (photo: PrizePhoto | null) => void;
}) {
  const pick = (file: File | null) => {
    if (photo) URL.revokeObjectURL(photo.url);
    onChange(file && { file, url: URL.createObjectURL(file) });
  };

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDropAccepted: ([picked]) => pick(picked),
    onDropRejected: () => toast.error('Ese archivo no sirve. Usa una sola imagen JPG o PNG.'),
    accept: ACCEPTED,
    multiple: false,
    // La zona sólo recibe lo que se arrastra: elegir es con el botón.
    noClick: true,
    noKeyboard: true,
  });

  return (
    <Box>
      <Typography sx={{ fontSize: 13, fontWeight: 700 }}>Foto del premio (opcional)</Typography>
      <Typography sx={{ mt: 0.25, mb: 1, fontSize: 12.5, color: 'text.secondary' }}>
        Es la imagen que acompaña al premio en los sorteos. JPG o PNG.
      </Typography>
      <Box
        {...getRootProps()}
        sx={{
          p: 2,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 1.5,
          borderRadius: '14px',
          border: '2px dashed',
          borderColor: isDragActive ? 'primary.main' : 'divider',
          bgcolor: (t) =>
            isDragActive ? alpha(t.palette.primary.main, 0.06) : alpha(t.palette.text.primary, 0.02),
        }}
      >
        <input
          {...getInputProps()}
          aria-label="Archivo de la foto"
        />
        {photo ? (
          <Box
            component="img"
            src={photo.url}
            alt="Foto elegida para el premio"
            sx={{ maxWidth: '100%', height: 180, objectFit: 'contain', borderRadius: '10px' }}
          />
        ) : (
          <Box sx={{ py: 2, textAlign: 'center', color: 'text.secondary' }}>
            <CardGiftcardRoundedIcon />
            <Typography sx={{ fontSize: 13 }}>
              {isDragActive ? 'Suéltala aquí' : 'Arrastra la foto aquí o elígela'}
            </Typography>
          </Box>
        )}
        <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 1 }}>
          <Button
            onClick={open}
            sx={kitButton.outline}
          >
            {photo ? 'Cambiar foto' : 'Elegir foto'}
          </Button>
          {photo && (
            <Button
              color="inherit"
              onClick={() => pick(null)}
              sx={{ fontSize: 13, textTransform: 'none', color: 'text.secondary' }}
            >
              Quitar foto
            </Button>
          )}
        </Box>
      </Box>
    </Box>
  );
}
