import type { ReactNode } from 'react';
import type { Theme } from '@mui/material';
import {
  Battery20, Battery50, BatteryAlert, BatteryChargingFull, BatteryFull,
  CleaningServices, DeviceHub, PowerSettingsNew, Refresh, RestartAlt, Router,
  Screenshot, SignalCellularAlt, SmartScreen, SpeakerPhone, SystemUpdate,
  TvOff, VolumeUp, Wifi,
} from '@mui/icons-material';
import type { DeviceActionName, KioskDevice } from '@/services/kiosk.service';
import type { SemanticRole } from '@/theme/semantic';

/* ─── Types ───────────────────────────────────────────────────────────────── */
export interface ActivityEntry {
  id: string;
  action: DeviceActionName;
  label: string;
  timestamp: Date;
  status: 'pending' | 'success' | 'error';
  errorMsg?: string;
}

export interface ScreenshotState {
  status: 'idle' | 'capturing' | 'ready';
  url?: string;
  /** Hora real de la foto (Last-Modified del blob). */
  capturedAt?: string | null;
}

export interface ActionDef {
  label: string;
  icon: ReactNode;
  action: DeviceActionName;
  color: SemanticRole;
  confirm?: string;
}

export type DeviceFilter = 'all' | 'online' | 'offline';

export const DEVICE_FILTERS: { value: DeviceFilter; label: string }[] = [
  { value: 'all', label: 'Todas' },
  { value: 'online', label: 'En línea' },
  { value: 'offline', label: 'Sin conexión' },
];

/** Lo más que se espera la captura nueva después de pedirla. */
export const CAPTURE_TIMEOUT_S = 32;
export const CAPTURE_POLL_MS = 4000;

/* ─── Formato ─────────────────────────────────────────────────────────────── */
const LOCALE = 'es';

export function formatClock(date: Date, withSeconds = false): string {
  return date.toLocaleTimeString(LOCALE, {
    hour: '2-digit',
    minute: '2-digit',
    ...(withSeconds ? { second: '2-digit' } : {}),
  });
}

export function formatLastSeen(iso?: string | null): string {
  return iso ? new Date(iso).toLocaleString(LOCALE, { dateStyle: 'short', timeStyle: 'short' }) : '—';
}

export function capturedLabel(iso?: string | null): string {
  if (!iso) return 'CAPTURA';
  const secs = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (secs < 60) return `CAPTURA · HACE ${Math.max(secs, 0)} S`;
  if (secs < 3600) return `CAPTURA · HACE ${Math.round(secs / 60)} MIN`;
  const d = new Date(iso);
  return `CAPTURA VIEJA · ${d.toLocaleDateString(LOCALE, { day: 'numeric', month: 'short' })} ${formatClock(d)}`.toUpperCase();
}

/**
 * Las tablets se nombran slug-de-la-tienda + caja ("..._caja08", "..-caja-1",
 * "..._cajacs"). El slug ya es el de la tienda abierta: lo que sirve para
 * ubicar la tablet es la caja.
 */
export function cajaLabel(name?: string): string {
  const m = /caja[-_]?([a-z0-9]+)\s*$/i.exec(name || '');
  if (!m) return name || 'Sin nombre';
  const id = m[1];
  return /^\d+$/.test(id) ? `Caja ${Number(id)}` : `Caja ${id.toUpperCase()}`;
}

export function hasWifi(device: Pick<KioskDevice, 'wiFiNetwork'>): boolean {
  return !!device.wiFiNetwork && device.wiFiNetwork !== '<unknown ssid>';
}

/* ─── Battery helpers ─────────────────────────────────────────────────────── */
function batteryRole(level: number, charging: boolean): SemanticRole {
  if (charging) return 'success';
  if (level >= 50) return 'success';
  if (level >= 20) return 'warning';
  return 'error';
}

export function batteryColor(theme: Theme, level: number, charging: boolean) {
  return theme.palette[batteryRole(level, charging)].main;
}

/**
 * Paleta EXCLUSIVA del mockup skeuomórfico de la tablet (`TabletFramePreview`).
 * No es design system: dibuja el hardware y una simulación de la pantalla del
 * dispositivo, siempre sobre negro, así que no debe seguir el theme del admin
 * (los tokens claros quedarían ilegibles sobre el negro del mockup).
 */
export const SCREEN = {
  batteryOk: '#4ade80',
  batteryLow: '#fbbf24',
  batteryCritical: '#f87171',
  accent: '#a78bfa',
  wifi: '#60a5fa',
  wifiOff: '#6b7280',
  body: 'linear-gradient(155deg, #1a1f2e 0%, #12151f 100%)',
  bodyButton: '#1e2538',
  camera: '#0a0c12',
} as const;

export function screenBatteryColor(level: number, charging: boolean) {
  if (charging || level >= 50) return SCREEN.batteryOk;
  if (level >= 20) return SCREEN.batteryLow;
  return SCREEN.batteryCritical;
}

export function BatteryIcon({ level, charging, size = 15 }: { level: number; charging: boolean; size?: number }) {
  const sx = { fontSize: size };
  if (charging) return <BatteryChargingFull sx={sx} />;
  if (level >= 80) return <BatteryFull sx={sx} />;
  if (level >= 40) return <Battery50 sx={sx} />;
  if (level >= 15) return <Battery20 sx={sx} />;
  return <BatteryAlert sx={sx} />;
}

/* ─── Action definitions ──────────────────────────────────────────────────── */
const ICON = { fontSize: 13 } as const;

/** Un solo nombre por acción: el mismo en el botón, el aviso y el registro. */
export const ACTION_LABELS: Record<DeviceActionName, string> = {
  'request-status':  'Pedir estado',
  'screen-on':       'Encender pantalla',
  'screen-off':      'Apagar pantalla',
  'screenshot':      'Captura',
  'identify':        'Identificar',
  'locate-sound':    'Localizar',
  'restart-app':     'Reiniciar app',
  'reload-home':     'Recargar inicio',
  'clear-cache':     'Limpiar caché',
  'clear-cookies':   'Limpiar cookies',
  'clear-form-data': 'Limpiar formularios',
  'update-kiosk':    'Actualizar app',
  'clear-app-data':  'Borrar datos',
  'open-wifi':       'Ajustes de WiFi',
  'open-settings':   'Ajustes',
  'upload-logs':     'Enviar registros',
  'reboot':          'Reiniciar tablet',
};

const def = (action: DeviceActionName, icon: ReactNode, color: SemanticRole, confirm?: string): ActionDef => ({
  action, icon, color, confirm, label: ACTION_LABELS[action],
});

export const QUICK_ACTIONS: ActionDef[] = [
  def('request-status', <Refresh sx={ICON} />, 'info'),
  def('screen-on', <SmartScreen sx={ICON} />, 'success'),
  def('screen-off', <TvOff sx={ICON} />, 'warning'),
  def('screenshot', <Screenshot sx={ICON} />, 'primary'),
  def('identify', <SpeakerPhone sx={ICON} />, 'info'),
  def('locate-sound', <VolumeUp sx={ICON} />, 'info'),
];

export const ADVANCED_ACTIONS: ActionDef[] = [
  def('restart-app', <RestartAlt sx={ICON} />, 'warning', '¿Reiniciar la aplicación del kiosko en esta tablet?'),
  def('reload-home', <Router sx={ICON} />, 'warning'),
  def('clear-cache', <CleaningServices sx={ICON} />, 'warning', '¿Limpiar la caché del navegador del kiosko?'),
  def('clear-cookies', <CleaningServices sx={ICON} />, 'warning', '¿Limpiar las cookies?'),
  def('update-kiosk', <SystemUpdate sx={ICON} />, 'info', '¿Actualizar la app del kiosko?'),
  def('clear-app-data', <DeviceHub sx={ICON} />, 'warning', '¿Borrar los datos de la app? Esto cierra la sesión de la tablet.'),
  def('open-wifi', <Wifi sx={ICON} />, 'info'),
  def('upload-logs', <SignalCellularAlt sx={ICON} />, 'info'),
  def('reboot', <PowerSettingsNew sx={ICON} />, 'error', '¿Reiniciar la tablet completa? Queda fuera de servicio hasta que vuelva a encender.'),
];

export const GROUP_ACTIONS: ActionDef[] = [
  def('request-status', <Refresh sx={ICON} />, 'info'),
  def('screen-on', <SmartScreen sx={ICON} />, 'success'),
  def('screen-off', <TvOff sx={ICON} />, 'warning'),
  def('restart-app', <RestartAlt sx={ICON} />, 'warning', '¿Reiniciar la app del kiosko en TODAS las tablets de la tienda?'),
  def('clear-cache', <CleaningServices sx={ICON} />, 'warning', '¿Limpiar la caché en TODAS las tablets de la tienda?'),
  def('reboot', <PowerSettingsNew sx={ICON} />, 'error', '¿Reiniciar por completo TODAS las tablets de la tienda? Quedan fuera de servicio hasta que vuelvan a encender.'),
];
