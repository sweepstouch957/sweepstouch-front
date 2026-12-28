'use client';

/**
 * Zona para soltar el PDF o la imagen del circular. Varios archivos = páginas (página 1, página 2…): se
 * ordenan por nombre (natural) y se suben como un solo circular. Un archivo solo sigue por la
 * subida de siempre. `footer` va dentro del marco, debajo del texto (traer del link).
 */
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import { alpha, Box, Chip, IconButton, Stack, Typography } from '@mui/material';
import { useState, type ReactNode } from 'react';
import { mb, sortFilesByName } from './utils';

export default function PdfDropzone({
  files,
  onChange,
  footer,
}: {
  files: File[];
  onChange: (files: File[]) => void;
  footer?: ReactNode;
}) {
  const [dragOver, setDragOver] = useState(false);
  const file = files[0] ?? null;
  const many = files.length > 1;

  const addFiles = (list: FileList | File[] | null | undefined) => {
    const arr = Array.from(list || []);
    if (arr.length) onChange(sortFilesByName([...files, ...arr]));
  };

  const title = many
    ? `${files.length} archivos (páginas), en este orden:`
    : file
      ? file.name
      : 'Arrastra el PDF del circular aquí';
  const hint = many
    ? `${mb(files.reduce((n, f) => n + f.size, 0))} en total · se leen como un solo circular`
    : file
      ? `${mb(file.size)} · la IA lee los productos al subirlo`
      : 'o haz clic para elegirlo (PDF, imagen o las páginas sueltas, todas juntas)';

  return (
    <Box
      onDragOver={(e: React.DragEvent) => {
        e.preventDefault();
        if (!dragOver) setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e: React.DragEvent) => {
        e.preventDefault();
        setDragOver(false);
        addFiles(e.dataTransfer.files);
      }}
      sx={{
        minHeight: 120,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 0.75,
        p: 2,
        textAlign: 'center',
        borderRadius: '14px',
        border: '2px dashed',
        borderColor: dragOver ? 'primary.main' : 'divider',
        bgcolor: (t) => alpha(dragOver ? t.palette.primary.main : t.palette.text.primary, 0.03),
        transition: 'border-color .15s, background-color .15s',
        '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
      }}
    >
      <Stack
        direction="row"
        alignItems="center"
        gap={0.5}
        sx={{ maxWidth: '100%', minWidth: 0 }}
      >
        <Box
          component="label"
          sx={{
            position: 'relative',
            minWidth: 0,
            cursor: 'pointer',
            borderRadius: 1,
            '&:hover .dz-title': { color: 'primary.main' },
            '&:focus-within': { outline: '2px solid', outlineColor: 'primary.main' },
          }}
        >
          <Typography
            className="dz-title"
            noWrap
            sx={{ fontSize: 14, fontWeight: 700 }}
          >
            {title}
          </Typography>
          <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>{hint}</Typography>
          <Box
            component="input"
            type="file"
            accept="application/pdf,image/*"
            multiple
            aria-label="Elegir el PDF o la imagen del circular"
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
              addFiles(e.target.files);
              e.target.value = '';
            }}
            sx={{
              position: 'absolute',
              width: 1,
              height: 1,
              overflow: 'hidden',
              clipPath: 'inset(50%)',
            }}
          />
        </Box>
        {file && (
          <IconButton
            size="small"
            aria-label={many ? 'Quitar los archivos' : 'Quitar archivo'}
            onClick={() => onChange([])}
          >
            <CloseRoundedIcon fontSize="small" />
          </IconButton>
        )}
      </Stack>
      {many && (
        <Stack
          direction="row"
          gap={0.75}
          flexWrap="wrap"
          justifyContent="center"
        >
          {files.map((f, i) => (
            <Chip
              key={f.name + i}
              size="small"
              variant="outlined"
              label={`${i + 1} · ${f.name} (${mb(f.size)})`}
              onDelete={() => onChange(files.filter((_, j) => j !== i))}
              sx={{ maxWidth: '100%' }}
            />
          ))}
        </Stack>
      )}
      {/* Con un archivo elegido ya no hace falta ofrecer el link. */}
      {!file && footer}
    </Box>
  );
}
