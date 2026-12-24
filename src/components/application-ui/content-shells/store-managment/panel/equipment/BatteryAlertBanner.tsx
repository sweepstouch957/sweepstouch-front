'use client';

import { alpha, Box, Button, Typography } from '@mui/material';
import type { BatteryReport, KioskDevice } from '@/services/kiosk.service';
import { downloadCsv } from '@/utils/downloadCsv';
import { kitButton } from '../../panel-kit';
import { batteryAlertText, cajaLabel, formatLastSeen } from './kiosk-constants';

/** Reporte de batería de todas las tablets, para abrir en Excel. */
export function exportBatteryCsv(report: BatteryReport, fileTag: string) {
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
 * Aviso de batería: sale sólo cuando hay una tablet en línea, con poca batería
 * y desenchufada, y lleva la acción para avisarle a la tienda.
 */
export function BatteryAlertBanner({
  alerts,
  onNotify,
}: {
  alerts: Pick<KioskDevice, 'identifier' | 'name' | 'batteryLevel'>[];
  onNotify: () => void;
}) {
  if (alerts.length === 0) return null;
  const { lead, rest } = batteryAlertText(alerts);

  return (
    <Box
      role="status"
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 1.5,
        px: 2.25,
        py: 1.5,
        borderRadius: '16px',
        border: '1px solid',
        borderColor: (t) => alpha(t.palette.warning.main, 0.45),
        bgcolor: (t) => alpha(t.palette.warning.main, 0.12),
      }}
    >
      <Typography sx={{ flex: '1 1 260px', minWidth: 0, fontSize: 13.5 }}>
        <Box
          component="span"
          sx={{ fontWeight: 700 }}
        >
          {lead}
        </Box>{' '}
        {rest}
      </Typography>
      <Button
        onClick={onNotify}
        sx={kitButton.outline}
      >
        Avisar por WhatsApp
      </Button>
    </Box>
  );
}
