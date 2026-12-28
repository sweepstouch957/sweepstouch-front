'use client';

import { kitButton } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { Box, Button, InputBase, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { cardBodySx, inputSx, MonitorCard, rowMetaSx } from './monitor-ui';
import { useQrCode } from './use-store-monitor';

/** Convierte un enlace en un código QR para imprimir o compartir. */
export default function QrCard({ defaultUrl }: { defaultUrl?: string }) {
  const [url, setUrl] = useState(defaultUrl || '');
  // Al abrir otro enlace en el teléfono de muestra, el campo lo toma.
  useEffect(() => {
    if (defaultUrl) setUrl(defaultUrl);
  }, [defaultUrl]);

  const qr = useQrCode();
  const image = qr.data?.previewDataUrl || qr.data?.cloudinary?.secure_url;

  return (
    <MonitorCard
      title="Código QR de un enlace"
      hint="Pega un enlace y descarga su código QR como imagen."
    >
      <Box sx={{ ...cardBodySx, display: 'grid', gap: 1.5 }}>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <InputBase
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://swtrcs.com/s/…"
            inputProps={{ 'aria-label': 'Enlace para el código QR' }}
            sx={{ ...inputSx, flex: 1, minWidth: 0 }}
          />
          <Button
            disabled={!url || qr.isPending}
            onClick={() => qr.mutate(url)}
            sx={kitButton.outline}
          >
            {qr.isPending ? 'Generando…' : 'Generar código'}
          </Button>
        </Box>
        {qr.isError && (
          <Typography
            role="alert"
            sx={{ ...rowMetaSx, color: 'error.main' }}
          >
            No se pudo generar el código. Revisa el enlace e inténtalo de nuevo.
          </Typography>
        )}
        {image && (
          <Box sx={{ display: 'grid', justifyItems: 'center', gap: 1 }}>
            <Box
              component="img"
              src={image}
              alt="Código QR del enlace"
              sx={{
                width: 220,
                height: 220,
                borderRadius: '12px',
                border: '1px solid',
                borderColor: 'divider',
              }}
            />
            <Button
              href={image}
              download="shortlink-qr.png"
              sx={kitButton.outline}
            >
              Descargar imagen
            </Button>
          </Box>
        )}
      </Box>
    </MonitorCard>
  );
}
