'use client';

import { alpha, Box, Button, Typography } from '@mui/material';
import { useCallback } from 'react';
import { useDropzone, type DropzoneOptions } from 'react-dropzone';
import { useController } from 'react-hook-form';
import toast from 'react-hot-toast';
import { kitButton } from '../../panel-kit';
import type { BrandFormValues } from './brand-form';

const ACCEPTED: DropzoneOptions['accept'] = { 'image/*': ['.jpeg', '.jpg', '.png'] };

/** Una vista previa local (`blob:`) deja de hacer falta cuando se cambia o se quita. */
const release = (url: string) => {
  if (url.startsWith('blob:')) URL.revokeObjectURL(url);
};

/**
 * Logo de la tienda: se arrastra o se elige. El archivo queda pendiente en el
 * formulario y recién se sube al guardar; quitarlo lo guarda vacío.
 */
export default function LogoInput() {
  const { field } = useController<BrandFormValues, 'logo'>({ name: 'logo' });
  const { url } = field.value;
  const { onChange } = field;

  const onDrop = useCallback(
    (files: File[]) => {
      const file = files[0];
      if (!file) return;
      release(url);
      onChange({ url: URL.createObjectURL(file), file });
    },
    [onChange, url]
  );

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDrop,
    onDropRejected: () => toast.error('Ese archivo no sirve como logo. Usa una imagen JPG o PNG.'),
    accept: ACCEPTED,
    maxFiles: 1,
    multiple: false,
    // La zona sólo recibe lo que se arrastra: elegir es con el botón.
    noClick: true,
    noKeyboard: true,
  });

  const remove = () => {
    release(url);
    onChange({ url: '', file: null });
  };

  return (
    <Box
      {...getRootProps()}
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.75,
        p: 1.75,
        minWidth: 0,
        borderRadius: '14px',
        border: '2px dashed',
        borderColor: isDragActive ? 'primary.main' : 'divider',
        bgcolor: (theme) =>
          isDragActive
            ? alpha(theme.palette.primary.main, 0.06)
            : alpha(theme.palette.text.primary, 0.02),
        transition: 'border-color .15s, background-color .15s',
        '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
      }}
    >
      <input
        {...getInputProps()}
        aria-label="Archivo del logo"
      />
      <Box
        sx={{
          width: 76,
          height: 76,
          borderRadius: '12px',
          bgcolor: (theme) => alpha(theme.palette.text.primary, 0.05),
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          overflow: 'hidden',
        }}
      >
        {url ? (
          <Box
            component="img"
            src={url}
            alt="Logo de la tienda"
            sx={{ width: '100%', height: '100%', objectFit: 'contain', p: 0.75 }}
          />
        ) : (
          <Typography sx={{ fontSize: 12, fontWeight: 700, color: 'text.secondary' }}>
            Logo
          </Typography>
        )}
      </Box>

      <Box sx={{ minWidth: 0 }}>
        <Typography sx={{ fontSize: 13.5, fontWeight: 700 }}>
          {isDragActive ? 'Suéltalo aquí' : 'Arrastra el logo aquí'}
        </Typography>
        <Typography sx={{ fontSize: 12.5, color: 'text.secondary', mt: 0.25 }}>
          JPG o PNG.
        </Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1 }}>
          <Button
            onClick={open}
            sx={kitButton.outline}
          >
            Elegir archivo
          </Button>
          {url && (
            <Button
              onClick={remove}
              sx={{
                minHeight: 40,
                px: 1.5,
                borderRadius: '12px',
                color: 'error.main',
                fontSize: 13.5,
                fontWeight: 600,
                textTransform: 'none',
              }}
            >
              Quitar logo
            </Button>
          )}
        </Box>
      </Box>
    </Box>
  );
}
