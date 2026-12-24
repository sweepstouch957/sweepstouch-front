'use client';

import * as React from 'react';
import {
  alpha, Box, Chip, CircularProgress, Collapse, Grid, LinearProgress, Stack, Typography, useTheme,
} from '@mui/material';
import {
  CheckCircle, ErrorOutline, FiberManualRecord, History, PhoneAndroid, SettingsRemote,
  SmartScreen, Wifi, WifiOff,
} from '@mui/icons-material';
import type { DeviceActionName, KioskDevice } from '@/services/kiosk.service';
import { tint, tintBorder } from '@/theme/semantic';
import {
  ADVANCED_ACTIONS, BatteryIcon, QUICK_ACTIONS, batteryColor, cajaLabel, formatClock, hasWifi,
  type ActionDef, type ActivityEntry, type ScreenshotState,
} from './kiosk-constants';
import { ActionPill, SectionToggle } from './kiosk-parts';
import { TabletFramePreview } from './TabletFramePreview';

/* ─── Device Stats Grid ───────────────────────────────────────────────────── */
function DeviceStatsGrid({ device }: { device: KioskDevice }) {
  const t = useTheme();
  const bColor = batteryColor(t, device.batteryLevel, device.isCharging);
  const wifi = hasWifi(device);
  const offColor = t.palette.text.disabled;

  const stats = [
    {
      icon: <Box sx={{ color: bColor, display: 'flex' }}><BatteryIcon level={device.batteryLevel}
charging={device.isCharging}
size={14} /></Box>,
      label: 'Batería',
      value: `${device.batteryLevel}%${device.isCharging ? ' ⚡' : ''}`,
      color: bColor,
    },
    {
      icon: <SmartScreen sx={{ fontSize: 14, color: device.screenOn ? t.palette.info.main : offColor }} />,
      label: 'Pantalla',
      value: device.screenOn ? 'Encendida' : 'Apagada',
      color: device.screenOn ? t.palette.info.main : offColor,
    },
    {
      icon: wifi ? <Wifi sx={{ fontSize: 14, color: 'info.main' }} /> : <WifiOff sx={{ fontSize: 14, color: offColor }} />,
      label: 'WiFi',
      value: wifi ? device.wiFiNetwork : 'Sin WiFi',
      color: wifi ? t.palette.info.main : offColor,
    },
    {
      icon: <SmartScreen sx={{ fontSize: 14, color: 'primary.main' }} />,
      label: 'App kiosko',
      value: `v${device.kioskVersion || '—'}`,
      color: t.palette.primary.main,
    },
    {
      icon: <PhoneAndroid sx={{ fontSize: 14, color: 'info.main' }} />,
      label: 'Android',
      value: device.androidVersion || '—',
      color: t.palette.info.main,
    },
    {
      icon: <FiberManualRecord sx={{ fontSize: 9, color: 'text.secondary' }} />,
      label: 'N.º de serie',
      value: device.serial || (device.imei ? String(device.imei).slice(0, 12) + '…' : '—'),
      color: t.palette.text.secondary,
    },
  ];

  return (
    <Grid container
spacing={1}>
      {stats.map((s, i) => (
        <Grid item
xs={6}
key={i}>
          <Box sx={{
            p: 1.25, borderRadius: 2,
            border: `1px solid ${t.palette.divider}`,
            background: alpha(t.palette.text.primary, 0.025),
          }}>
            <Stack direction="row"
alignItems="center"
spacing={0.5}
mb={0.35}>
              {s.icon}
              <Typography sx={{ fontSize: '0.58rem', color: t.palette.text.disabled, fontWeight: 700, letterSpacing: '0.06em' }}>
                {s.label.toUpperCase()}
              </Typography>
            </Stack>
            <Typography noWrap
sx={{ fontSize: '0.73rem', fontWeight: 700, color: s.color }}>
              {s.value}
            </Typography>
          </Box>
        </Grid>
      ))}
    </Grid>
  );
}

/* ─── Activity Log ────────────────────────────────────────────────────────── */
function ActivityLogPanel({ entries }: { entries: ActivityEntry[] }) {
  const t = useTheme();
  if (entries.length === 0) {
    return (
      <Box sx={{ py: 2.5, textAlign: 'center' }}>
        <History sx={{ fontSize: 20, color: t.palette.text.disabled, mb: 0.5 }} />
        <Typography sx={{ fontSize: '0.7rem', color: t.palette.text.disabled }}>
          Sin acciones recientes
        </Typography>
      </Box>
    );
  }

  return (
    <Stack spacing={0.5}
sx={{ maxHeight: 200, overflowY: 'auto' }}>
      {entries.map((e) => (
        <Box key={e.id}
sx={{
          display: 'flex', alignItems: 'center', gap: 1,
          px: 1.25, py: 0.75, borderRadius: 1.5,
          background: alpha(t.palette.text.primary, 0.02),
          border: `1px solid ${t.palette.divider}`,
          transition: 'background 0.1s',
        }}>
          {e.status === 'pending' && <CircularProgress size={12}
sx={{ color: 'info.main', flexShrink: 0 }} />}
          {e.status === 'success' && <CheckCircle sx={{ fontSize: 14, color: 'success.main', flexShrink: 0 }} />}
          {e.status === 'error'   && <ErrorOutline sx={{ fontSize: 14, color: 'error.main', flexShrink: 0 }} />}

          <Box flex={1}
minWidth={0}>
            <Typography noWrap
sx={{ fontSize: '0.68rem', fontWeight: 600, color: t.palette.text.secondary }}>
              {e.label}
            </Typography>
            {e.errorMsg && (
              <Typography sx={{ fontSize: '0.58rem', color: 'error.main' }}>{e.errorMsg}</Typography>
            )}
          </Box>

          <Typography sx={{ fontSize: '0.58rem', color: t.palette.text.disabled, flexShrink: 0, fontFamily: 'monospace' }}>
            {formatClock(e.timestamp, true)}
          </Typography>
        </Box>
      ))}
    </Stack>
  );
}

/* ─── Device Detail View ──────────────────────────────────────────────────── */
export function KioskDeviceDetail({ device, onAction, loadingAction, activityLog, screenshot, onClearScreenshot, onImgError }: {
  device: KioskDevice;
  onAction: (identifier: string, action: ActionDef) => void;
  loadingAction: DeviceActionName | null;
  activityLog: ActivityEntry[];
  screenshot?: ScreenshotState;
  onClearScreenshot?: () => void;
  onImgError?: () => void;
}) {
  const t = useTheme();
  const [showAdvanced, setShowAdvanced] = React.useState(false);
  const [showLog, setShowLog] = React.useState(true);
  const bColor = batteryColor(t, device.batteryLevel, device.isCharging);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>

      {/* Device header */}
      <Box sx={{
        p: 2, borderRadius: 2.5,
        border: `1px solid ${t.palette.divider}`,
        background: alpha(t.palette.text.primary, 0.025),
        backgroundImage: device.online
          ? `radial-gradient(ellipse at top right, ${tint(t, 'success', 0.04)} 0%, transparent 60%)`
          : 'none',
      }}>
        <Stack direction="row"
alignItems="center"
spacing={1.5}>
          <Box sx={{
            width: 44, height: 44, borderRadius: 2, flexShrink: 0,
            background: device.online
              ? `linear-gradient(135deg, ${tint(t, 'success', 0.18)}, ${tint(t, 'info', 0.1)})`
              : alpha(t.palette.text.primary, 0.06),
            border: `1.5px solid ${device.online ? tintBorder(t, 'success', 0.3) : t.palette.divider}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: device.online ? t.palette.success.main : t.palette.text.secondary,
          }}>
            <PhoneAndroid sx={{ fontSize: 24 }} />
          </Box>
          <Box flex={1}
minWidth={0}>
            <Typography variant="subtitle1"
fontWeight={800}
noWrap
sx={{ letterSpacing: '-0.02em', color: t.palette.text.primary }}>
              {cajaLabel(device.name)}
            </Typography>
            <Typography noWrap
title={device.name}
sx={{ fontSize: '0.72rem', color: t.palette.text.secondary }}>
              {[device.model, device.brand, device.serial && `S/N ${device.serial}`].filter(Boolean).join(' · ')}
            </Typography>
            <Typography noWrap
title={device.name}
sx={{ fontSize: '0.62rem', color: t.palette.text.disabled, fontFamily: 'monospace' }}>
              {device.name}
            </Typography>
          </Box>
          <Chip
            label={device.online ? '● En línea' : '○ Sin conexión'}
            size="small"
            sx={{
              height: 24, fontSize: '0.68rem', fontWeight: 700, flexShrink: 0,
              bgcolor: device.online ? tint(t, 'success', 0.1) : alpha(t.palette.text.primary, 0.06),
              color: device.online ? t.palette.success.main : t.palette.text.secondary,
              border: `1px solid ${device.online ? tintBorder(t, 'success', 0.3) : t.palette.divider}`,
            }}
          />
        </Stack>
      </Box>

      {/* Tablet preview + stats two-column */}
      <Grid container
spacing={2}
alignItems="flex-start">
        <Grid item
xs={12}
sm={5}>
          <Box sx={{
            borderRadius: 2.5,
            border: `1px solid ${t.palette.divider}`,
            background: t.palette.mode === 'dark'
              ? 'radial-gradient(ellipse at center, rgba(15,23,42,0.8) 0%, rgba(8,12,24,0.95) 100%)'
              : alpha(t.palette.common.black, 0.03),
          }}>
            <TabletFramePreview device={device}
screenshot={screenshot}
onClearScreenshot={onClearScreenshot}
onImgError={onImgError} />
          </Box>
          {/* El dibujo de la tablet no es su pantalla: que no se confunda con una captura. */}
          {(!screenshot || screenshot.status === 'idle') && (
            <Typography sx={{ fontSize: '0.62rem', color: t.palette.text.disabled, textAlign: 'center', mt: 0.75 }}>
              Vista simulada. Usa «Captura» para ver la pantalla real.
            </Typography>
          )}
        </Grid>

        <Grid item
xs={12}
sm={7}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, pt: { xs: 0, sm: 0.5 } }}>
            {/* Stats */}
            <Box sx={{ p: 1.75, borderRadius: 2.5, border: `1px solid ${t.palette.divider}`, background: alpha(t.palette.text.primary, 0.025) }}>
              <Typography sx={{ fontSize: '0.6rem', fontWeight: 700, color: t.palette.text.secondary, letterSpacing: '0.08em', mb: 1.25 }}>
                ESTADO DEL DISPOSITIVO
              </Typography>
              <DeviceStatsGrid device={device} />
            </Box>

            {/* Battery bar */}
            <Box sx={{ p: 1.75, borderRadius: 2.5, border: `1px solid ${t.palette.divider}`, background: alpha(t.palette.text.primary, 0.025) }}>
              <Stack direction="row"
justifyContent="space-between"
alignItems="center"
mb={1}>
                <Stack direction="row"
alignItems="center"
spacing={0.5}>
                  <Box sx={{ color: bColor, display: 'flex', alignItems: 'center' }}>
                    <BatteryIcon level={device.batteryLevel}
charging={device.isCharging}
size={13} />
                  </Box>
                  <Typography sx={{ fontSize: '0.62rem', color: t.palette.text.secondary, fontWeight: 600 }}>
                    Nivel de batería{device.isCharging ? ' · cargando' : ''}
                  </Typography>
                </Stack>
                <Typography sx={{ fontSize: '0.72rem', color: bColor, fontWeight: 800, fontFamily: 'monospace' }}>
                  {device.batteryLevel}%
                </Typography>
              </Stack>
              <LinearProgress
                variant="determinate"
                value={device.batteryLevel}
                sx={{
                  height: 7, borderRadius: 4,
                  bgcolor: alpha(bColor, 0.1),
                  '& .MuiLinearProgress-bar': {
                    bgcolor: bColor, borderRadius: 4,
                    transition: 'width 1.2s cubic-bezier(0.4,0,0.2,1)',
                  },
                }}
              />
            </Box>
          </Box>
        </Grid>
      </Grid>

      {/* Quick Actions */}
      <Box sx={{ borderRadius: 2.5, border: `1px solid ${t.palette.divider}`, overflow: 'hidden' }}>
        <Box sx={{ px: 1.75, pt: 1.5, pb: 1.25, background: alpha(t.palette.text.primary, 0.025) }}>
          <Typography sx={{ fontSize: '0.6rem', fontWeight: 700, color: t.palette.text.secondary, letterSpacing: '0.08em', mb: 1.25 }}>
            ACCIONES RÁPIDAS
          </Typography>
          <Stack direction="row"
flexWrap="wrap"
gap={0.75}>
            {QUICK_ACTIONS.map((a) => (
              <ActionPill
                key={a.action}
def={a}
                loading={loadingAction === a.action}
                disabled={loadingAction !== null || (a.action === 'screenshot' && screenshot?.status === 'capturing')}
                onClick={() => onAction(device.identifier, a)}
              />
            ))}
          </Stack>
        </Box>
      </Box>

      {/* Advanced Actions */}
      <Box sx={{ borderRadius: 2.5, border: `1px solid ${t.palette.divider}`, overflow: 'hidden' }}>
        <SectionToggle
          label="ACCIONES AVANZADAS"
          icon={<SettingsRemote sx={{ fontSize: 14 }} />}
          open={showAdvanced}
          onToggle={() => setShowAdvanced(p => !p)}
        />
        <Collapse in={showAdvanced}>
          <Box sx={{ px: 1.75, pb: 1.5, pt: 1.25, background: alpha(t.palette.common.black, t.palette.mode === 'dark' ? 0.2 : 0.03), borderTop: `1px solid ${t.palette.divider}` }}>
            <Stack direction="row"
flexWrap="wrap"
gap={0.75}>
              {ADVANCED_ACTIONS.map((a) => (
                <ActionPill
                  key={a.action}
def={a}
                  loading={loadingAction === a.action}
                  disabled={loadingAction !== null}
                  onClick={() => onAction(device.identifier, a)}
                />
              ))}
            </Stack>
          </Box>
        </Collapse>
      </Box>

      {/* Activity Log */}
      <Box sx={{ borderRadius: 2.5, border: `1px solid ${t.palette.divider}`, overflow: 'hidden' }}>
        <SectionToggle
          label="REGISTRO DE ACCIONES"
          icon={<History sx={{ fontSize: 14 }} />}
          open={showLog}
          onToggle={() => setShowLog(p => !p)}
          badge={activityLog.length}
        />
        <Collapse in={showLog}>
          <Box sx={{ px: 1.5, pb: 1.5, pt: 1, background: alpha(t.palette.common.black, t.palette.mode === 'dark' ? 0.2 : 0.03), borderTop: `1px solid ${t.palette.divider}` }}>
            <ActivityLogPanel entries={activityLog} />
          </Box>
        </Collapse>
      </Box>
    </Box>
  );
}
