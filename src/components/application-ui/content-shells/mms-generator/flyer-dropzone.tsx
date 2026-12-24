'use client';

import UploadFileRoundedIcon from '@mui/icons-material/UploadFileRounded';
import { alpha, Box, Typography } from '@mui/material';
import { useRef } from 'react';

type Props = {
  file: File | null;
  /** Vista previa del archivo cuando es una imagen (un PDF no tiene). */
  preview: string;
  onPick: (file?: File | null) => void;
};

const megabytes = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;

/** Zona para elegir el flyer: se toca para buscar el archivo o se arrastra encima. */
export default function FlyerDropzone({ file, preview, onPick }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <Box>
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.jpg,.jpeg,.png,.webp"
        hidden
        onChange={(e) => onPick(e.target.files?.[0])}
      />
      <Box
        component="button"
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(e: React.DragEvent) => e.preventDefault()}
        onDrop={(e: React.DragEvent) => {
          e.preventDefault();
          onPick(e.dataTransfer.files[0]);
        }}
        sx={{
          width: '100%',
          px: 2,
          py: 3,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 0.5,
          textAlign: 'center',
          fontFamily: 'inherit',
          color: 'text.primary',
          cursor: 'pointer',
          border: '1.5px dashed',
          borderColor: file ? 'primary.main' : 'divider',
          borderRadius: '14px',
          bgcolor: (t) => alpha(t.palette.primary.main, file ? 0.04 : 0),
          transition: 'border-color .15s, background-color .15s',
          '&:hover': { borderColor: 'primary.main', bgcolor: (t) => alpha(t.palette.primary.main, 0.04) },
          '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main' },
          '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
        }}
      >
        <UploadFileRoundedIcon sx={{ fontSize: 30, color: file ? 'primary.main' : 'text.disabled' }} />
        <Typography sx={{ fontSize: 14, fontWeight: 700, overflowWrap: 'anywhere' }}>
          {file ? file.name : 'Toca para elegir el flyer o arrástralo aquí'}
        </Typography>
        <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>
          {file
            ? `${megabytes(file.size)} · Toca para cambiarlo`
            : 'PDF o imagen (JPG, PNG o WebP), de hasta 10 MB'}
        </Typography>
      </Box>

      {preview && (
        <Box
          component="img"
          src={preview}
          alt="Vista del flyer elegido"
          sx={{ mt: 1.5, width: '100%', maxHeight: 220, objectFit: 'contain', borderRadius: '12px' }}
        />
      )}
    </Box>
  );
}
