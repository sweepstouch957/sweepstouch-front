'use client';

import ImageOutlined from '@mui/icons-material/ImageOutlined';
import { alpha, Box, Button, Typography } from '@mui/material';
import { useRef, type ChangeEvent } from 'react';
import { kitButton } from '../../panel-kit';
import { useObjectUrl } from './use-object-url';

/** Imagen de un formulario: la URL ya guardada y, si se eligió otra, el archivo por subir. */
export interface ImageValue {
  url: string;
  file: File | null;
}

interface Props {
  title: string;
  /** Para qué se usa la imagen, en una línea. */
  hint: string;
  value: ImageValue;
  onChange: (next: ImageValue) => void;
}

const THUMB = 56;

/** Fila de imagen del diseño: miniatura, para qué sirve, y Cambiar / Quitar. */
export default function ImageField({ title, hint, value, onChange }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const fileUrl = useObjectUrl(value.file);
  const src = fileUrl || (value.file ? '' : value.url);
  const hasImage = Boolean(value.file || value.url);
  const subject = title.toLowerCase();

  const pick = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Se limpia para que elegir otra vez el mismo archivo vuelva a avisar.
    event.target.value = '';
    if (file) onChange({ url: value.url, file });
  };

  return (
    <Box
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 1.5,
        p: 1.5,
        minWidth: 0,
        borderRadius: '14px',
        border: '1.5px dashed',
        borderColor: 'divider',
        bgcolor: (t) => alpha(t.palette.text.primary, 0.02),
      }}
    >
      <Box
        sx={{
          width: THUMB,
          height: THUMB,
          flexShrink: 0,
          borderRadius: '10px',
          overflow: 'hidden',
          display: 'grid',
          placeItems: 'center',
          color: 'primary.main',
          bgcolor: (t) => alpha(t.palette.primary.main, 0.14),
        }}
      >
        {src ? (
          <Box
            component="img"
            src={src}
            alt={title}
            sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        ) : (
          <ImageOutlined fontSize="small" />
        )}
      </Box>

      <Box sx={{ flex: '1 1 130px', minWidth: 0 }}>
        <Typography sx={{ fontSize: 13.5, fontWeight: 700 }}>{title}</Typography>
        <Typography sx={{ fontSize: 12.5, color: 'text.secondary', lineHeight: 1.4 }}>
          {hint}
        </Typography>
      </Box>

      <input
        ref={input}
        type="file"
        hidden
        accept="image/*"
        aria-label={`Archivo: ${subject}`}
        onChange={pick}
      />
      <Button
        aria-label={`${hasImage ? 'Cambiar' : 'Subir'} ${subject}`}
        onClick={() => input.current?.click()}
        sx={kitButton.outline}
      >
        {hasImage ? 'Cambiar' : 'Subir'}
      </Button>
      {hasImage && (
        <Button
          aria-label={`Quitar ${subject}`}
          // Sin archivo y sin URL = se quitó: al guardar también se borra la guardada.
          onClick={() => onChange({ url: '', file: null })}
          sx={{
            minHeight: 40,
            px: 1.25,
            borderRadius: '12px',
            color: 'error.main',
            fontSize: 13.5,
            fontWeight: 700,
            textTransform: 'none',
          }}
        >
          Quitar
        </Button>
      )}
    </Box>
  );
}
