'use client';

import * as React from 'react';
import {
  Box, Dialog, DialogContent, DialogTitle, IconButton, Stack, Tooltip, Typography,
} from '@mui/material';
import {
  Close, PowerSettingsNew, Screenshot, SmartScreen, TouchApp, Wifi, WifiOff,
} from '@mui/icons-material';
import type { KioskDevice } from '@/services/kiosk.service';
import {
  BatteryIcon, CAPTURE_TIMEOUT_S, SCREEN, cajaLabel, capturedLabel, formatClock,
  formatLastSeen, hasWifi, screenBatteryColor, type ScreenshotState,
} from './kiosk-constants';

/* ─── Tablet Frame Preview ────────────────────────────────────────────────── */
export function TabletFramePreview({
  device,
  screenshot,
  onClearScreenshot,
  onImgError,
}: {
  device: KioskDevice;
  screenshot?: ScreenshotState;
  onClearScreenshot?: () => void;
  /** El link de la captura es firmado y vence (~35 min): pedir uno fresco. */
  onImgError?: () => void;
}) {
  const bColor = screenBatteryColor(device.batteryLevel, device.isCharging);
  const [time, setTime] = React.useState(() => formatClock(new Date()));
  const [countdown, setCountdown] = React.useState<number | null>(null);
  // Los kioscos van montados en horizontal (capturas 1340x800): ese es el
  // default; sólo una captura vertical lo gira.
  const [imgOrientation, setImgOrientation] = React.useState<'portrait' | 'landscape'>('landscape');
  const [zoom, setZoom] = React.useState(false);

  // Detect screenshot orientation when URL changes
  React.useEffect(() => {
    if (screenshot?.status === 'ready' && screenshot.url) {
      const img = new Image();
      img.onload = () => {
        setImgOrientation(img.naturalWidth > img.naturalHeight ? 'landscape' : 'portrait');
      };
      img.src = screenshot.url;
    } else {
      setImgOrientation('landscape');
    }
  }, [screenshot?.url, screenshot?.status]);

  React.useEffect(() => {
    const t = setInterval(() => {
      setTime(formatClock(new Date()));
    }, 10000);
    return () => clearInterval(t);
  }, []);

  React.useEffect(() => {
    if (screenshot?.status === 'capturing') {
      setCountdown(CAPTURE_TIMEOUT_S);
      const t = setInterval(() => {
        setCountdown(p => (p !== null && p > 0 ? p - 1 : null));
      }, 1000);
      return () => clearInterval(t);
    } else {
      setCountdown(null);
    }
  }, [screenshot?.status]);

  const wifi = hasWifi(device);
  const isOnlineOn  = device.online && device.screenOn;
  const isOnlineOff = device.online && !device.screenOn;

  const isLandscape = imgOrientation === 'landscape';
  // Portrait: 210×300 | Landscape: 320×220 — swap frame dims to match real orientation
  const frameW = isLandscape ? 340 : 210;
  const frameH = isLandscape ? 220 : 300;

  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', py: 2, transition: 'all 0.3s ease' }}>
      {/* Tablet body */}
      <Box sx={{
        position: 'relative',
        width: frameW,
        height: frameH,
        borderRadius: '22px',
        background: SCREEN.body,
        boxShadow: [
          '0 0 0 1.5px rgba(255,255,255,0.07)',
          '0 0 0 2.5px rgba(0,0,0,0.7)',
          '0 28px 56px rgba(0,0,0,0.55)',
          isOnlineOn ? '0 0 50px rgba(74,222,128,0.06)' : '',
        ].filter(Boolean).join(', '),
        transition: 'width 0.3s ease, height 0.3s ease, box-shadow 0.6s ease',
      }}>
        {/* Camera — top-center (portrait) or left-center (landscape) */}
        <Box sx={isLandscape ? {
          position: 'absolute', left: 9, top: '50%',
          transform: 'translateY(-50%)',
          width: 7, height: 7, borderRadius: '50%',
          background: SCREEN.camera,
          border: '1px solid rgba(255,255,255,0.05)',
          '&::after': { content: '""', position: 'absolute', top: 1.5, left: 1.5, width: 3, height: 3, borderRadius: '50%', background: 'rgba(96,165,250,0.2)' },
        } : {
          position: 'absolute', top: 9, left: '50%',
          transform: 'translateX(-50%)',
          width: 7, height: 7, borderRadius: '50%',
          background: SCREEN.camera,
          border: '1px solid rgba(255,255,255,0.05)',
          '&::after': { content: '""', position: 'absolute', top: 1.5, left: 1.5, width: 3, height: 3, borderRadius: '50%', background: 'rgba(96,165,250,0.2)' },
        }} />

        {/* Buttons — landscape: top edge | portrait: right edge */}
        {isLandscape ? (
          <>
            <Box sx={{ position: 'absolute', top: -3, right: 64, height: 3, width: 26, borderRadius: '3px 3px 0 0', background: SCREEN.bodyButton }} />
            <Box sx={{ position: 'absolute', top: -3, right: 108, height: 3, width: 18, borderRadius: '3px 3px 0 0', background: SCREEN.bodyButton }} />
            <Box sx={{ position: 'absolute', top: -3, right: 134, height: 3, width: 18, borderRadius: '3px 3px 0 0', background: SCREEN.bodyButton }} />
          </>
        ) : (
          <>
            <Box sx={{ position: 'absolute', right: -3, top: 64, width: 3, height: 26, borderRadius: '0 3px 3px 0', background: SCREEN.bodyButton }} />
            <Box sx={{ position: 'absolute', right: -3, top: 108, width: 3, height: 18, borderRadius: '0 3px 3px 0', background: SCREEN.bodyButton }} />
            <Box sx={{ position: 'absolute', right: -3, top: 134, width: 3, height: 18, borderRadius: '0 3px 3px 0', background: SCREEN.bodyButton }} />
          </>
        )}

        {/* Screen bezel */}
        <Box sx={{
          position: 'absolute',
          top: isLandscape ? 10 : 20,
          left: isLandscape ? 20 : 10,
          right: isLandscape ? 14 : 10,
          bottom: isLandscape ? 10 : 14,
          borderRadius: '14px',
          overflow: 'hidden',
          background: '#000',
          boxShadow: 'inset 0 0 14px rgba(0,0,0,0.9)',
          transition: 'top 0.3s, left 0.3s, right 0.3s, bottom 0.3s',
        }}>

          {/* ── SCREENSHOT READY ── */}
          {screenshot?.status === 'ready' && screenshot.url ? (
            <Box sx={{ height: '100%', position: 'relative', background: '#000' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={screenshot.url}
                alt="Captura de pantalla"
                onError={onImgError}
                onClick={() => setZoom(true)}
                title="Ver en grande"
                style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block', cursor: 'zoom-in' }}
              />
              <Dialog open={zoom}
onClose={() => setZoom(false)}
maxWidth="lg"
fullWidth>
                <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 1.5 }}>
                  <Typography fontWeight={800}
sx={{ flex: 1 }}
noWrap>
                    {cajaLabel(device.name)} · {capturedLabel(screenshot.capturedAt).toLowerCase()}
                  </Typography>
                  <IconButton size="small"
onClick={() => setZoom(false)}
aria-label="Cerrar">
                    <Close fontSize="small" />
                  </IconButton>
                </DialogTitle>
                <DialogContent sx={{ p: 0, bgcolor: '#000', display: 'flex', justifyContent: 'center' }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={screenshot.url}
                    alt={`Captura ${cajaLabel(device.name)}`}
                    onClick={() => setZoom(false)}
                    style={{ width: '100%', maxHeight: '80vh', objectFit: 'contain', display: 'block', cursor: 'zoom-out' }}
                  />
                </DialogContent>
              </Dialog>
              {onClearScreenshot && (
                <Tooltip title="Cerrar captura">
                  <Box
                    component="button"
                    onClick={onClearScreenshot}
                    sx={{
                      all: 'unset', position: 'absolute', top: 4, right: 4,
                      width: 18, height: 18, borderRadius: '50%',
                      bgcolor: 'rgba(0,0,0,0.65)',
                      border: '1px solid rgba(255,255,255,0.2)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      cursor: 'pointer',
                      color: 'rgba(255,255,255,0.8)',
                      transition: 'background 0.15s',
                      '&:hover': { bgcolor: 'rgba(0,0,0,0.9)' },
                    }}
                  >
                    <Close sx={{ fontSize: 11 }} />
                  </Box>
                </Tooltip>
              )}
              <Box sx={{
                position: 'absolute', bottom: 0, left: 0, right: 0,
                px: 1, py: 0.5,
                background: 'linear-gradient(to top, rgba(0,0,0,0.7) 0%, transparent 100%)',
                display: 'flex', alignItems: 'center', gap: 0.5,
              }}>
                <Screenshot sx={{ fontSize: 9, color: SCREEN.accent }} />
                <Typography sx={{ fontSize: '0.44rem', color: SCREEN.accent, fontWeight: 700, letterSpacing: '0.05em' }}>
                  {capturedLabel(screenshot.capturedAt)}
                </Typography>
              </Box>
            </Box>

          ) : screenshot?.status === 'capturing' ? (
            /* ── CAPTURING ── */
            <Box sx={{
              height: '100%', display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center', gap: 1,
              background: 'radial-gradient(ellipse at center, #0d0618 0%, #04020a 100%)',
            }}>
              <Box sx={{
                width: 36, height: 36, borderRadius: '50%',
                background: 'rgba(167,139,250,0.1)',
                border: '1px solid rgba(167,139,250,0.25)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                animation: 'screenshot-pulse 1.5s ease-in-out infinite',
                '@keyframes screenshot-pulse': {
                  '0%, 100%': { boxShadow: '0 0 0 0 rgba(167,139,250,0.3)' },
                  '50%':      { boxShadow: '0 0 0 8px rgba(167,139,250,0)' },
                },
              }}>
                <Screenshot sx={{ fontSize: 18, color: SCREEN.accent }} />
              </Box>
              <Typography sx={{ fontSize: '0.54rem', color: SCREEN.accent, fontWeight: 800, letterSpacing: '0.1em' }}>
                CAPTURANDO
              </Typography>
              {countdown !== null && (
                <Typography sx={{ fontSize: '0.7rem', color: 'rgba(167,139,250,0.6)', fontFamily: 'monospace', fontWeight: 700 }}>
                  máx. {countdown} s
                </Typography>
              )}
            </Box>

          ) : (
            <>
          {/* ── ONLINE + SCREEN ON ── */}
          {isOnlineOn && (
            <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', background: 'linear-gradient(180deg, #080e1c 0%, #0b1426 60%, #080e1c 100%)' }}>
              {/* Status bar */}
              <Box sx={{ height: 20, px: 1.5, background: 'rgba(0,0,0,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
                <Typography sx={{ fontSize: '0.52rem', color: 'rgba(255,255,255,0.8)', fontFamily: 'monospace', fontWeight: 700, letterSpacing: '0.04em' }}>
                  {time}
                </Typography>
                <Stack direction="row"
spacing={0.35}
alignItems="center">
                  {wifi
                    ? <Wifi sx={{ fontSize: 9, color: SCREEN.wifi }} />
                    : <WifiOff sx={{ fontSize: 9, color: SCREEN.wifiOff }} />
                  }
                  <Box sx={{ color: bColor, display: 'flex', alignItems: 'center' }}>
                    <BatteryIcon level={device.batteryLevel}
charging={device.isCharging}
size={11} />
                  </Box>
                  <Typography sx={{ fontSize: '0.48rem', color: bColor, fontFamily: 'monospace', fontWeight: 700 }}>
                    {device.batteryLevel}%
                  </Typography>
                </Stack>
              </Box>

              {/* Kiosk content */}
              <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 0.75, px: 1 }}>
                {/* Logo */}
                <Box sx={{
                  width: 42, height: 42, borderRadius: '11px',
                  background: 'linear-gradient(135deg, #4ade80 0%, #22d3ee 50%, #60a5fa 100%)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  boxShadow: '0 0 18px rgba(74,222,128,0.32)',
                  mb: 0.25,
                }}>
                  <SmartScreen sx={{ fontSize: 24, color: '#000' }} />
                </Box>

                <Typography sx={{ fontSize: '0.58rem', fontWeight: 800, color: '#fff', letterSpacing: '0.14em', textAlign: 'center' }}>
                  SWEEPSTOUCH
                </Typography>

                <Typography sx={{ fontSize: '0.46rem', color: 'rgba(255,255,255,0.35)', letterSpacing: '0.05em' }}>
                  Kiosko v{device.kioskVersion || '—'}
                </Typography>

                {/* Touch CTA */}
                <Box sx={{
                  mt: 1, px: 1.5, py: 0.75, borderRadius: '10px',
                  background: 'rgba(74,222,128,0.07)',
                  border: '1px solid rgba(74,222,128,0.2)',
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.35,
                }}>
                  <TouchApp sx={{ fontSize: 18, color: SCREEN.batteryOk }} />
                  <Typography sx={{ fontSize: '0.46rem', color: SCREEN.batteryOk, fontWeight: 800, letterSpacing: '0.08em', textAlign: 'center', lineHeight: 1.4 }}>
                    TOCA PARA{'\n'}PARTICIPAR
                  </Typography>
                </Box>

                {/* WiFi label */}
                {wifi && (
                  <Box sx={{
                    mt: 0.5, display: 'flex', alignItems: 'center', gap: 0.35,
                    px: 0.75, py: 0.25, borderRadius: 99,
                    background: 'rgba(96,165,250,0.06)',
                    border: '1px solid rgba(96,165,250,0.12)',
                    maxWidth: '90%', overflow: 'hidden',
                  }}>
                    <Wifi sx={{ fontSize: 8, color: SCREEN.wifi, flexShrink: 0 }} />
                    <Typography noWrap
sx={{ fontSize: '0.44rem', color: SCREEN.wifi, maxWidth: 72 }}>
                      {device.wiFiNetwork}
                    </Typography>
                  </Box>
                )}
              </Box>
            </Box>
          )}

          {/* ── ONLINE + SCREEN OFF ── */}
          {isOnlineOff && (
            <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 1, background: '#000' }}>
              <Box sx={{
                width: 30, height: 30, borderRadius: '50%',
                background: 'rgba(255,255,255,0.02)',
                border: '1px solid rgba(255,255,255,0.04)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <PowerSettingsNew sx={{ fontSize: 15, color: 'rgba(255,255,255,0.08)' }} />
              </Box>
              <Typography sx={{ fontSize: '0.52rem', color: 'rgba(255,255,255,0.1)', fontWeight: 600, letterSpacing: '0.06em' }}>
                PANTALLA APAGADA
              </Typography>
              <Stack direction="row"
alignItems="center"
gap={0.35}>
                <Box sx={{ color: bColor, display: 'flex', alignItems: 'center' }}>
                  <BatteryIcon level={device.batteryLevel}
charging={device.isCharging}
size={11} />
                </Box>
                <Typography sx={{ fontSize: '0.48rem', color: bColor, fontFamily: 'monospace' }}>
                  {device.batteryLevel}%
                </Typography>
              </Stack>
            </Box>
          )}

          {/* ── OFFLINE ── */}
          {!device.online && (
            <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 1.25, background: 'linear-gradient(180deg, #06060c 0%, #040408 100%)' }}>
              <WifiOff sx={{ fontSize: 26, color: 'rgba(255,255,255,0.07)' }} />
              <Box sx={{ textAlign: 'center' }}>
                <Typography sx={{ fontSize: '0.54rem', color: 'rgba(255,255,255,0.12)', fontWeight: 800, letterSpacing: '0.1em' }}>
                  SIN CONEXIÓN
                </Typography>
                {device.lastSeen && (
                  <Typography sx={{ fontSize: '0.44rem', color: 'rgba(255,255,255,0.07)', mt: 0.5 }}>
                    {formatLastSeen(device.lastSeen)}
                  </Typography>
                )}
              </Box>
            </Box>
          )}
          </>
          )}
        </Box>

        {/* Online glow bar */}
        {device.online && (
          <Box sx={{
            position: 'absolute', bottom: 5, left: '50%', transform: 'translateX(-50%)',
            width: 24, height: 3, borderRadius: 99,
            background: SCREEN.batteryOk,
            boxShadow: `0 0 8px ${SCREEN.batteryOk}`,
            animation: 'glow-pulse 2s ease-in-out infinite',
            '@keyframes glow-pulse': {
              '0%, 100%': { opacity: 1, boxShadow: `0 0 8px ${SCREEN.batteryOk}` },
              '50%':       { opacity: 0.5, boxShadow: `0 0 4px ${SCREEN.batteryOk}` },
            },
          }} />
        )}
      </Box>
    </Box>
  );
}
