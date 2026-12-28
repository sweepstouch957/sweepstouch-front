'use client';

import * as React from 'react';
import { alpha, Box, CircularProgress, Collapse, Stack, Typography } from '@mui/material';
import { CheckCircle, ErrorOutline } from '@mui/icons-material';
import type { DeviceActionName, KioskDevice } from '@/services/kiosk.service';
import { PanelCard, StatusPill } from '../../panel-kit';
import {
  ADVANCED_ACTIONS, QUICK_ACTIONS, REBOOT_ACTION, SCREENSHOT_ACTION, batteryText, cajaLabel,
  capturedLabel, formatClock, hasWifi, lastSeenLabel, screenText,
  type ActionDef, type ActivityEntry, type ScreenshotState,
} from './kiosk-constants';
import { ActionButton, ToggleRow } from './kiosk-parts';
import { TabletFramePreview } from './TabletFramePreview';

const twoColumns = { display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 1 } as const;

/** Los datos de la tablet en una rejilla de dos columnas separada por líneas. */
function DeviceFacts({ device }: { device: KioskDevice }) {
  const facts: [string, string][] = [
    ['Batería', batteryText(device)],
    ['Pantalla', screenText(device)],
    ['WiFi', hasWifi(device) ? device.wiFiNetwork : 'Sin WiFi'],
    ['Versión de la app', device.kioskVersion || 'Sin dato'],
    ['Android', device.androidVersion || 'Sin dato'],
    ['Última conexión', lastSeenLabel(device.lastSeen)],
  ];
  return (
    <Box
      component="dl"
      sx={{
        ...twoColumns,
        gap: '1px',
        m: 0,
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: '12px',
        overflow: 'hidden',
        bgcolor: 'divider',
      }}
    >
      {facts.map(([label, value]) => (
        <Box
          key={label}
          sx={{ bgcolor: 'background.paper', px: 1.5, py: 1.1, minWidth: 0 }}
        >
          <Typography
            component="dt"
            sx={{ fontSize: 12, color: 'text.secondary' }}
          >
            {label}
          </Typography>
          <Typography
            component="dd"
            noWrap
            title={value}
            sx={{ m: 0, fontSize: 13.5, fontWeight: 700 }}
          >
            {value}
          </Typography>
        </Box>
      ))}
    </Box>
  );
}

/** Las órdenes enviadas a esta tablet desde que se abrió la página, con su resultado. */
function ActivityLog({ entries }: { entries: ActivityEntry[] }) {
  if (entries.length === 0) {
    return (
      <Typography sx={{ py: 1, fontSize: 12.5, color: 'text.secondary' }}>
        Todavía no le mandaste ninguna orden.
      </Typography>
    );
  }
  return (
    <Stack
      component="ul"
      sx={{ m: 0, p: 0, listStyle: 'none', maxHeight: 200, overflowY: 'auto' }}
    >
      {entries.map((entry) => (
        <Box
          component="li"
          key={entry.id}
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            py: 0.75,
            borderTop: '1px solid',
            borderColor: 'divider',
            '&:first-of-type': { borderTop: 0 },
          }}
        >
          {entry.status === 'pending' && (
            <CircularProgress
              size={14}
              sx={{ flexShrink: 0 }}
            />
          )}
          {entry.status === 'success' && (
            <CheckCircle sx={{ fontSize: 16, color: 'success.main', flexShrink: 0 }} />
          )}
          {entry.status === 'error' && (
            <ErrorOutline sx={{ fontSize: 16, color: 'error.main', flexShrink: 0 }} />
          )}
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography
              noWrap
              sx={{ fontSize: 13, fontWeight: 600 }}
            >
              {entry.label}
            </Typography>
            {entry.errorMsg && (
              <Typography sx={{ fontSize: 12, color: 'error.main' }}>{entry.errorMsg}</Typography>
            )}
          </Box>
          <Typography
            sx={{ fontSize: 12, color: 'text.secondary', flexShrink: 0, fontVariantNumeric: 'tabular-nums' }}
          >
            {formatClock(entry.timestamp, true)}
          </Typography>
        </Box>
      ))}
    </Stack>
  );
}

/**
 * Detalle de la tablet elegida: su pantalla, sus datos y las órdenes que se le
 * pueden mandar. Presentacional: el shell confirma y ejecuta cada orden.
 */
export function KioskDeviceDetail({ device, onAction, loadingAction, activityLog, screenshot, onImgError }: {
  device: KioskDevice;
  onAction: (identifier: string, action: ActionDef) => void;
  loadingAction: DeviceActionName | null;
  activityLog: ActivityEntry[];
  screenshot?: ScreenshotState;
  onImgError?: () => void;
}) {
  const [showAdvanced, setShowAdvanced] = React.useState(false);
  const [showLog, setShowLog] = React.useState(false);
  const busy = loadingAction !== null;
  const capturing = screenshot?.status === 'capturing';
  const model = [device.model, device.serial && `Serie ${device.serial}`].filter(Boolean).join(' · ');

  const button = (def: ActionDef, fullWidth = false) => (
    <ActionButton
      key={def.action}
      def={def}
      fullWidth={fullWidth}
      loading={loadingAction === def.action}
      disabled={busy}
      onClick={() => onAction(device.identifier, def)}
    />
  );

  return (
    <PanelCard
      component="aside"
      aria-label={`Detalle de ${cajaLabel(device.name)}`}
      sx={{ p: 2.25, display: 'flex', flexDirection: 'column', gap: 1.75 }}
    >
      <Stack
        direction="row"
        alignItems="center"
        gap={1.25}
      >
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography
            component="h2"
            noWrap
            sx={{ m: 0, fontSize: 15, fontWeight: 700 }}
          >
            {cajaLabel(device.name)}
          </Typography>
          <Typography
            noWrap
            title={device.name}
            sx={{ fontSize: 12.5, color: 'text.secondary' }}
          >
            {model || device.name}
          </Typography>
        </Box>
        <StatusPill
          label={device.online ? 'En línea' : 'Sin conexión'}
          tone={device.online ? 'success' : 'error'}
        />
      </Stack>

      <TabletFramePreview
        device={device}
        screenshot={screenshot}
        onImgError={onImgError}
      />
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        gap={1.25}
      >
        <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>
          {screenshot?.status === 'ready' ? capturedLabel(screenshot.capturedAt) : 'Sin captura a la vista'}
        </Typography>
        <ActionButton
          def={SCREENSHOT_ACTION}
          loading={loadingAction === 'screenshot' || capturing}
          disabled={busy || capturing}
          onClick={() => onAction(device.identifier, SCREENSHOT_ACTION)}
        />
      </Stack>

      <DeviceFacts device={device} />

      <Box sx={twoColumns}>{QUICK_ACTIONS.map((def) => button(def))}</Box>

      <Box sx={{ borderTop: '1px solid', borderColor: 'divider', pt: 1 }}>
        <ToggleRow
          label="Soporte avanzado"
          open={showAdvanced}
          onToggle={() => setShowAdvanced((open) => !open)}
        />
        <Collapse
          in={showAdvanced}
          unmountOnExit
        >
          <Stack
            gap={1}
            sx={{ mt: 0.75 }}
          >
            <Box sx={twoColumns}>{ADVANCED_ACTIONS.map((def) => button(def))}</Box>
            {button(REBOOT_ACTION, true)}
            <Typography sx={{ fontSize: 12, color: 'text.secondary', lineHeight: 1.5 }}>
              Reiniciar la tablet la deja fuera unos 2 minutos. Siempre pide confirmación.
            </Typography>
          </Stack>
        </Collapse>
      </Box>

      <Box sx={{ borderTop: '1px solid', borderColor: 'divider', pt: 1 }}>
        <ToggleRow
          label="Órdenes enviadas"
          count={activityLog.length}
          open={showLog}
          onToggle={() => setShowLog((open) => !open)}
        />
        <Collapse
          in={showLog}
          unmountOnExit
        >
          <Box
            sx={{
              mt: 0.5,
              px: 1.5,
              borderRadius: '12px',
              bgcolor: (t) => alpha(t.palette.text.primary, 0.03),
            }}
          >
            <ActivityLog entries={activityLog} />
          </Box>
        </Collapse>
      </Box>
    </PanelCard>
  );
}
