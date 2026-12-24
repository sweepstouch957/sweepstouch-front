'use client';

import * as React from 'react';
import {
  alpha, Box, CircularProgress, Dialog, DialogContent, DialogTitle, IconButton, Typography,
} from '@mui/material';
import { Close } from '@mui/icons-material';
import type { KioskDevice } from '@/services/kiosk.service';
import {
  CAPTURE_TIMEOUT_S, cajaLabel, capturedLabel, lastSeenLabel, type ScreenshotState,
} from './kiosk-constants';

/** Qué decir en el marco cuando no hay captura que mostrar. */
function idleMessage(device: KioskDevice): { title: string; hint: string } {
  if (!device.online) {
    return {
      title: 'Sin conexión',
      hint: `No se puede ver su pantalla hasta que vuelva. Última vez: ${lastSeenLabel(device.lastSeen).toLowerCase()}.`,
    };
  }
  if (!device.screenOn) {
    return { title: 'Pantalla apagada', hint: 'Enciéndela y toca «Tomar captura» para ver qué muestra.' };
  }
  return { title: 'Sin captura todavía', hint: 'Toca «Tomar captura» para ver su pantalla real.' };
}

/** Segundos que faltan para dejar de esperar la captura pedida. */
function useCountdown(running: boolean): number | null {
  const [left, setLeft] = React.useState<number | null>(null);
  React.useEffect(() => {
    if (!running) {
      setLeft(null);
      return undefined;
    }
    setLeft(CAPTURE_TIMEOUT_S);
    const timer = setInterval(() => setLeft((s) => (s !== null && s > 0 ? s - 1 : null)), 1000);
    return () => clearInterval(timer);
  }, [running]);
  return left;
}

/**
 * La pantalla de la tablet: la captura real cuando la hay (se amplía al tocarla)
 * o, si no, una línea que dice por qué no se ve y qué hacer.
 */
export function TabletFramePreview({
  device,
  screenshot,
  onImgError,
}: {
  device: KioskDevice;
  screenshot?: ScreenshotState;
  /** El link de la captura es firmado y vence (~35 min): pedir uno fresco. */
  onImgError?: () => void;
}) {
  const [zoom, setZoom] = React.useState(false);
  const capturing = screenshot?.status === 'capturing';
  const countdown = useCountdown(capturing);
  const ready = screenshot?.status === 'ready' && !!screenshot.url;
  const idle = idleMessage(device);
  const label = cajaLabel(device.name);

  return (
    <Box
      sx={{
        p: '10px',
        borderRadius: '18px',
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: (t) => alpha(t.palette.text.primary, 0.05),
      }}
    >
      <Box
        sx={{
          aspectRatio: '16 / 10',
          borderRadius: '10px',
          overflow: 'hidden',
          bgcolor: 'background.paper',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 0.5,
          px: ready ? 0 : 2,
          textAlign: 'center',
        }}
      >
        {ready ? (
          <Box
            component="button"
            type="button"
            onClick={() => setZoom(true)}
            aria-label={`Ver la captura de ${label} en grande`}
            sx={{
              width: '100%',
              height: '100%',
              p: 0,
              border: 0,
              bgcolor: 'transparent',
              cursor: 'zoom-in',
              '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: -2 },
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={screenshot?.url}
              alt={`Pantalla de ${label}`}
              onError={onImgError}
              style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
            />
          </Box>
        ) : capturing ? (
          <>
            <CircularProgress size={22} />
            <Typography sx={{ mt: 0.5, fontSize: 13.5, fontWeight: 700 }}>Tomando captura…</Typography>
            {countdown !== null && (
              <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>
                Puede tardar hasta {countdown} s.
              </Typography>
            )}
          </>
        ) : (
          <>
            <Typography sx={{ fontSize: 13.5, fontWeight: 700 }}>{idle.title}</Typography>
            <Typography sx={{ fontSize: 12.5, color: 'text.secondary', lineHeight: 1.45, maxWidth: 260 }}>
              {idle.hint}
            </Typography>
          </>
        )}
      </Box>

      <Dialog
        open={zoom && ready}
        onClose={() => setZoom(false)}
        maxWidth="lg"
        fullWidth
      >
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 1.5 }}>
          <Typography
            noWrap
            sx={{ flex: 1, fontSize: 15, fontWeight: 700 }}
          >
            {label} · {capturedLabel(screenshot?.capturedAt).toLowerCase()}
          </Typography>
          <IconButton
            size="small"
            onClick={() => setZoom(false)}
            aria-label="Cerrar"
          >
            <Close fontSize="small" />
          </IconButton>
        </DialogTitle>
        <DialogContent
          sx={{
            p: 0,
            display: 'flex',
            justifyContent: 'center',
            bgcolor: (t) => alpha(t.palette.text.primary, 0.05),
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={screenshot?.url}
            alt={`Pantalla de ${label}`}
            onClick={() => setZoom(false)}
            style={{ width: '100%', maxHeight: '80vh', objectFit: 'contain', display: 'block', cursor: 'zoom-out' }}
          />
        </DialogContent>
      </Dialog>
    </Box>
  );
}
