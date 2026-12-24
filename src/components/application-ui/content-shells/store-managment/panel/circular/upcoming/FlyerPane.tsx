'use client';

/**
 * El flyer fijo al lado de los productos: se compara de corrido, sin abrir y cerrar la imagen.
 * Un clic lo acerca (se mueve con el scroll) y otro lo vuelve a mostrar entero.
 */
import { Box, Typography } from '@mui/material';
import { useState } from 'react';

export default function FlyerPane({ url }: { url: string }) {
  const [zoom, setZoom] = useState(false);
  return (
    <Box sx={{ position: 'sticky', top: 8, width: '38%', maxWidth: 520, flexShrink: 0 }}>
      <Typography sx={{ mb: 0.75, fontSize: 12.5, color: 'text.secondary' }}>
        {zoom ? 'Clic para verlo entero.' : 'Clic en el flyer para acercarlo.'}
      </Typography>
      <Box
        sx={{
          maxHeight: 'calc(100dvh - 240px)',
          minHeight: 280,
          overflow: 'auto',
          borderRadius: 2.5,
          border: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Box
          component="button"
          type="button"
          aria-pressed={zoom}
          aria-label={zoom ? 'Ver el flyer entero' : 'Acercar el flyer'}
          onClick={(e: React.MouseEvent<HTMLButtonElement>) => {
            // Se acerca al punto tocado, no a la esquina de arriba.
            const btn = e.currentTarget;
            const box = btn.parentElement;
            const r = btn.getBoundingClientRect();
            const x = r.width ? (e.clientX - r.left) / r.width : 0;
            const y = r.height ? (e.clientY - r.top) / r.height : 0;
            const next = !zoom;
            setZoom(next);
            requestAnimationFrame(() => {
              if (!box || !next) return;
              box.scrollLeft = x * btn.offsetWidth - box.clientWidth / 2;
              box.scrollTop = y * btn.offsetHeight - box.clientHeight / 2;
            });
          }}
          sx={{
            display: 'block',
            width: zoom ? '240%' : '100%',
            p: 0,
            border: 0,
            bgcolor: 'common.white',
            cursor: zoom ? 'zoom-out' : 'zoom-in',
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={url}
            alt="Flyer de donde salieron estos productos"
            style={{ width: '100%', display: 'block' }}
          />
        </Box>
      </Box>
    </Box>
  );
}
