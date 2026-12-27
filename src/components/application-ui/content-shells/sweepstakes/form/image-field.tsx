'use client';

import AddPhotoAlternateRoundedIcon from '@mui/icons-material/AddPhotoAlternateRounded';
import { Box, Button, CircularProgress, Typography } from '@mui/material';
import { useEffect, useMemo, useState, type DragEvent } from 'react';
import { rowActionSx } from '../../store-managment/panel/billing/billing-ui';

/** Dirección para mostrar una imagen guardada o un archivo recién elegido. */
export function usePreviewUrl(image?: string | File) {
  const url = useMemo(() => (image instanceof File ? URL.createObjectURL(image) : image || ''), [image]);
  useEffect(() => {
    if (!(image instanceof File)) return undefined;
    return () => URL.revokeObjectURL(url);
  }, [image, url]);
  return url;
}

/**
 * Recuadro para poner una imagen: se toca o se arrastra. Tiene la forma de la medida
 * pedida, así se ve si la pieza va parada o acostada antes de subirla.
 */
export default function ImageField({
  label,
  image,
  ratio,
  busy = false,
  onFile,
  onClear,
}: {
  label: string;
  image?: string | File;
  /** ancho / alto de la medida ideal. */
  ratio: number;
  busy?: boolean;
  onFile: (file: File) => void;
  onClear: () => void;
}) {
  const [dragging, setDragging] = useState(false);
  const preview = usePreviewUrl(image);

  const take = (file?: File) => {
    if (file?.type.startsWith('image/')) onFile(file);
  };
  const drop = (event: DragEvent) => {
    event.preventDefault();
    setDragging(false);
    take(event.dataTransfer.files?.[0]);
  };

  return (
    // El ancho sale del alto tope: un arte parado a todo el ancho sería una caja gigante.
    <Box sx={{ width: '100%', maxWidth: Math.max(180, Math.round(220 * ratio)) }}>
      <Box
        component="label"
        onDragOver={(e: DragEvent) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={drop}
        sx={{
          position: 'relative',
          display: 'grid',
          placeItems: 'center',
          aspectRatio: String(ratio),
          minHeight: 96,
          width: '100%',
          overflow: 'hidden',
          borderRadius: '12px',
          border: '1.5px dashed',
          borderColor: dragging ? 'primary.main' : 'divider',
          bgcolor: 'action.hover',
          cursor: 'pointer',
          '&:hover': { borderColor: 'primary.main' },
          '&:focus-within': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 },
        }}
      >
        <Box
          component="input"
          type="file"
          accept="image/*"
          aria-label={label}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
            take(e.target.files?.[0]);
            // Permite volver a elegir el mismo archivo después de quitarlo.
            e.target.value = '';
          }}
          sx={{ position: 'absolute', opacity: 0, width: 1, height: 1 }}
        />
        {busy ? (
          <CircularProgress
            size={26}
            aria-label="Subiendo la imagen"
          />
        ) : preview ? (
          // `contain`: recortarla aquí engaña sobre cómo se va a ver.
          <Box
            component="img"
            src={preview}
            alt={label}
            sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain' }}
          />
        ) : (
          <Box sx={{ px: 1.5, textAlign: 'center', color: 'text.secondary' }}>
            <AddPhotoAlternateRoundedIcon />
            <Typography sx={{ fontSize: 12.5, fontWeight: 600 }}>Toca o arrastra la imagen</Typography>
          </Box>
        )}
      </Box>

      {preview && !busy && (
        <Box sx={{ mt: 0.5, display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
          <Button
            component="a"
            href={preview}
            target="_blank"
            rel="noopener"
            sx={{ ...rowActionSx, color: 'text.secondary' }}
          >
            Ver en grande
          </Button>
          <Button
            onClick={onClear}
            aria-label={`Quitar ${label}`}
            sx={{ ...rowActionSx, color: 'error.main' }}
          >
            Quitar
          </Button>
        </Box>
      )}
    </Box>
  );
}
