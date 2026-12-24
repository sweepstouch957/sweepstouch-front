'use client';

import { alpha, Box, Chip, IconButton, Skeleton, Stack, Tooltip, Typography, useTheme } from '@mui/material';
import { BatteryAlert, BatteryChargingFull, Download, NotificationsActive, Refresh } from '@mui/icons-material';
import type { BatteryReport } from '@/services/kiosk.service';
import { tint, tintBorder } from '@/theme/semantic';
import { downloadCsv } from '@/utils/downloadCsv';
import { cajaLabel, formatLastSeen } from './kiosk-constants';

function exportBatteryCsv(report: BatteryReport, fileTag: string) {
  downloadCsv(
    `bateria-tablets-${fileTag}-${new Date().toISOString().slice(0, 10)}.csv`,
    ['Caja', 'Nombre', 'En línea', 'Batería %', 'Cargando', 'Pantalla', 'WiFi', 'Última conexión', 'Alerta'],
    report.devices.map((d) => [
      cajaLabel(d.name),
      d.name,
      d.online ? 'Sí' : 'No',
      d.batteryLevel,
      d.isCharging ? 'Sí' : 'No',
      d.screenOn ? 'Encendida' : 'Apagada',
      d.wiFiNetwork || '—',
      formatLastSeen(d.lastSeen),
      d.alert ? (d.alertReason ?? 'Alerta') : '',
    ])
  );
}

/**
 * Franja de batería: cuántas cargan y cuáles están en alerta (en línea, sin
 * cargar y por debajo del umbral). Los conteos en línea / sin conexión viven
 * en el encabezado del panel, de una sola fuente.
 */
export function BatteryAlertBanner({
  report,
  isLoading,
  isFetching,
  fileTag,
  onRefresh,
  onNotify,
}: {
  report?: BatteryReport;
  isLoading: boolean;
  isFetching: boolean;
  /** Para el nombre del CSV: slug de la tienda. */
  fileTag: string;
  onRefresh: () => void;
  onNotify: () => void;
}) {
  const t = useTheme();
  const alerts = report?.alerts ?? [];
  const hasAlerts = alerts.length > 0;
  const iconButtonSx = { width: 26, height: 26, border: `1px solid ${t.palette.divider}`, borderRadius: 1 };

  return (
    <Box sx={{ mb: 2 }}>
      <Box sx={{
        borderRadius: 2, border: `1px solid ${t.palette.divider}`,
        background: alpha(t.palette.text.primary, 0.02),
        px: 1.75, py: 1,
        display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap',
        justifyContent: 'space-between',
      }}>
        <Stack direction="row"
alignItems="center"
spacing={2}
flexWrap="wrap">
          {isLoading ? (
            <Stack direction="row"
spacing={1}>{[1, 2].map((i) => <Skeleton key={i}
width={80}
height={20}
sx={{ borderRadius: 1 }} />)}</Stack>
          ) : !report ? (
            <Typography sx={{ fontSize: '0.65rem', fontWeight: 700, color: 'text.secondary' }}>
              No se pudo cargar el reporte de batería
            </Typography>
          ) : (
            <>
              <Stack direction="row"
alignItems="center"
spacing={0.5}>
                <BatteryChargingFull sx={{ fontSize: 13, color: 'success.main' }} />
                <Typography sx={{ fontSize: '0.65rem', fontWeight: 700, color: 'success.main' }}>
                  {report.charging} cargando
                </Typography>
              </Stack>
              <Stack direction="row"
alignItems="center"
spacing={0.5}>
                <BatteryAlert sx={{ fontSize: 13, color: hasAlerts ? 'error.main' : 'text.disabled' }} />
                <Typography sx={{ fontSize: '0.65rem', fontWeight: 700, color: hasAlerts ? 'error.main' : 'text.disabled' }}>
                  {hasAlerts ? `${alerts.length} con batería baja` : 'Sin alertas de batería'}
                </Typography>
              </Stack>
            </>
          )}
        </Stack>

        <Stack direction="row"
alignItems="center"
spacing={0.75}>
          <Tooltip title="Actualizar reporte de batería">
            <span>
              <IconButton size="small"
onClick={onRefresh}
disabled={isFetching}
sx={iconButtonSx}
aria-label="Actualizar reporte de batería">
                <Refresh sx={{ fontSize: 13 }} />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title="Exportar reporte (CSV)">
            <span>
              <IconButton
                size="small"
                onClick={() => report && exportBatteryCsv(report, fileTag)}
                disabled={!report?.devices.length}
                sx={iconButtonSx}
                aria-label="Exportar reporte de batería"
              >
                <Download sx={{ fontSize: 13 }} />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title="Avisar batería baja por WhatsApp">
            <IconButton
              size="small"
              onClick={onNotify}
              aria-label="Avisar batería baja por WhatsApp"
              sx={{
                width: 26, height: 26, borderRadius: 1,
                border: `1px solid ${tintBorder(t, 'error', hasAlerts ? 0.4 : 0.15)}`,
                color: hasAlerts ? t.palette.error.main : t.palette.text.secondary,
                bgcolor: hasAlerts ? tint(t, 'error', 0.08) : 'transparent',
              }}
            >
              <NotificationsActive sx={{ fontSize: 13 }} />
            </IconButton>
          </Tooltip>
        </Stack>
      </Box>

      {hasAlerts && (
        <Box sx={{ mt: 0.75, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
          {alerts.map((d) => (
            <Box key={d.identifier}
sx={{
              display: 'flex', alignItems: 'center', gap: 1,
              px: 1.5, py: 0.75, borderRadius: 1.5,
              border: `1px solid ${tintBorder(t, 'error', 0.2)}`,
              background: tint(t, 'error', 0.04),
            }}>
              <BatteryAlert sx={{ fontSize: 14, color: 'error.main', flexShrink: 0 }} />
              <Typography sx={{ fontSize: '0.68rem', fontWeight: 700, color: 'error.main', flex: 1 }}>
                {cajaLabel(d.name)}
              </Typography>
              <Chip
                label={`${d.batteryLevel}%`}
                size="small"
                sx={{ height: 18, fontSize: '0.6rem', fontWeight: 800, bgcolor: tint(t, 'error', 0.12), color: 'error.main', '& .MuiChip-label': { px: 0.65 } }}
              />
              <Typography sx={{ fontSize: '0.6rem', color: t.palette.text.secondary }}>no está cargando</Typography>
            </Box>
          ))}
        </Box>
      )}
    </Box>
  );
}
