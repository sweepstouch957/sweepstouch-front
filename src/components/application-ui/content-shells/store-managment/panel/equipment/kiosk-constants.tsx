import type { DeviceActionName, KioskDevice } from '@/services/kiosk.service';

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
  action: DeviceActionName;
  /** Deja la tablet fuera de servicio un rato: botón rojo y confirmación en rojo. */
  danger?: boolean;
  /** Pregunta que se hace antes de enviar la orden. Sin ella, se envía directo. */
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

/** Por debajo de este porcentaje la batería cuenta como baja (el mismo umbral del reporte). */
export const LOW_BATTERY = 40;

/* ─── Formato ─────────────────────────────────────────────────────────────── */
const LOCALE = 'es';

export function formatClock(date: Date, withSeconds = false): string {
  return date.toLocaleTimeString(LOCALE, {
    hour: '2-digit',
    minute: '2-digit',
    ...(withSeconds ? { second: '2-digit' } : {}),
  });
}

/** Fecha y hora exactas, para el archivo que se exporta. */
export function formatLastSeen(iso?: string | null): string {
  return iso ? new Date(iso).toLocaleString(LOCALE, { dateStyle: 'short', timeStyle: 'short' }) : '—';
}

const DAY_MS = 24 * 60 * 60 * 1000;
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** Hace cuánto se vio la tablet, como se dice hablando: "Hace 2 min", "Ayer, 21:14". */
export function lastSeenLabel(iso?: string | null, now = new Date()): string {
  const seen = iso ? new Date(iso) : null;
  if (!seen || Number.isNaN(seen.getTime())) return 'Sin dato';

  const mins = Math.floor((now.getTime() - seen.getTime()) / 60000);
  if (mins < 1) return 'Hace un momento';
  if (mins < 60) return `Hace ${mins} min`;

  const days = Math.round((startOfDay(now) - startOfDay(seen)) / DAY_MS);
  if (days === 0) return `Hoy, ${formatClock(seen)}`;
  if (days === 1) return `Ayer, ${formatClock(seen)}`;
  return `${seen.toLocaleDateString(LOCALE, { day: 'numeric', month: 'short' })}, ${formatClock(seen)}`;
}

/** De cuándo es la captura que se está viendo. */
export function capturedLabel(iso?: string | null, now = new Date()): string {
  if (!iso) return 'Captura real';
  const taken = new Date(iso);
  const secs = Math.round((now.getTime() - taken.getTime()) / 1000);
  if (secs < 60) return `Captura real · hace ${Math.max(secs, 0)} s`;
  if (secs < 3600) return `Captura real · hace ${Math.round(secs / 60)} min`;
  return `Captura vieja · ${taken.toLocaleDateString(LOCALE, { day: 'numeric', month: 'short' })} ${formatClock(taken)}`;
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

/* ─── Batería ─────────────────────────────────────────────────────────────── */
type BatteryInfo = Pick<KioskDevice, 'online' | 'batteryLevel' | 'isCharging'>;

/** En línea, con poca batería y sin cargador: la que se va a apagar si nadie la conecta. */
export const isBatteryAlert = (device: BatteryInfo) =>
  device.online && !device.isCharging && device.batteryLevel < LOW_BATTERY;

/** "92% · cargando". De una tablet sin conexión no se sabe: el último dato ya no vale. */
export function batteryText(device: BatteryInfo): string {
  if (!device.online) return 'Sin dato';
  return `${device.batteryLevel}% · ${device.isCharging ? 'cargando' : 'desenchufada'}`;
}

export function screenText(device: Pick<KioskDevice, 'online' | 'screenOn'>): string {
  if (!device.online) return 'Sin dato';
  return device.screenOn ? 'Encendida' : 'Apagada';
}

/** El aviso de batería en dos partes: lo que pasa (en negrita) y qué hacer. */
export function batteryAlertText(alerts: Pick<KioskDevice, 'name' | 'batteryLevel'>[]): {
  lead: string;
  rest: string;
} {
  if (alerts.length === 1) {
    const [only] = alerts;
    return {
      lead: `${cajaLabel(only.name)} está en ${only.batteryLevel}% y desenchufada.`,
      rest: 'Pídele a la tienda que la conecte antes de que se apague.',
    };
  }
  const names = alerts.map((d) => cajaLabel(d.name));
  const list = `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}`;
  return {
    lead: `${list} tienen batería baja y están desenchufadas.`,
    rest: 'Pídele a la tienda que las conecte antes de que se apaguen.',
  };
}

/* ─── Órdenes ─────────────────────────────────────────────────────────────── */

/** Un solo nombre por orden: el mismo en el botón, el aviso y el historial. */
export const ACTION_LABELS: Record<DeviceActionName, string> = {
  'request-status':  'Pedir estado',
  'screen-on':       'Encender pantalla',
  'screen-off':      'Apagar pantalla',
  'screenshot':      'Tomar captura',
  'identify':        'Identificar',
  'locate-sound':    'Hacerla sonar',
  'restart-app':     'Reiniciar la app',
  'reload-home':     'Recargar inicio',
  'clear-cache':     'Borrar caché',
  'clear-cookies':   'Borrar cookies',
  'clear-form-data': 'Borrar formularios',
  'update-kiosk':    'Actualizar la app',
  'clear-app-data':  'Borrar datos de la app',
  'open-wifi':       'Abrir ajustes de WiFi',
  'open-settings':   'Abrir ajustes',
  'upload-logs':     'Enviar registros',
  'reboot':          'Reiniciar la tablet completa',
};

const def = (action: DeviceActionName, extra: Partial<ActionDef> = {}): ActionDef => ({
  action,
  label: ACTION_LABELS[action],
  ...extra,
});

/** La captura va aparte, junto a la pantalla de la tablet. */
export const SCREENSHOT_ACTION = def('screenshot');

/** Lo de todos los días, a la vista en el detalle de la tablet. */
export const QUICK_ACTIONS: ActionDef[] = [
  def('screen-on'),
  def('screen-off'),
  def('restart-app', { confirm: '¿Reiniciar la aplicación del kiosko en esta tablet?' }),
  def('locate-sound'),
  def('request-status'),
  def('identify'),
];

/** Soporte: plegado, para quien sabe qué está haciendo. */
export const ADVANCED_ACTIONS: ActionDef[] = [
  def('clear-cache', { confirm: '¿Limpiar la caché del navegador del kiosko?' }),
  def('clear-cookies', { confirm: '¿Limpiar las cookies?' }),
  def('update-kiosk', { confirm: '¿Actualizar la app del kiosko?' }),
  def('upload-logs'),
  def('reload-home'),
  def('open-wifi'),
  def('clear-app-data', { confirm: '¿Borrar los datos de la app? Esto cierra la sesión de la tablet.' }),
];

export const REBOOT_ACTION = def('reboot', {
  danger: true,
  confirm: '¿Reiniciar la tablet completa? Queda fuera de servicio hasta que vuelva a encender.',
});

/** Órdenes para todas las tablets de la tienda, con el nombre en plural. */
export const GROUP_ACTIONS: ActionDef[] = [
  def('request-status'),
  def('screen-on', { label: 'Encender pantallas' }),
  def('screen-off', { label: 'Apagar pantallas' }),
  def('restart-app', {
    confirm: '¿Reiniciar la app del kiosko en TODAS las tablets de la tienda?',
  }),
  def('clear-cache', { confirm: '¿Limpiar la caché en TODAS las tablets de la tienda?' }),
  def('reboot', {
    label: 'Reiniciar las tablets',
    danger: true,
    confirm:
      '¿Reiniciar por completo TODAS las tablets de la tienda? Quedan fuera de servicio hasta que vuelvan a encender.',
  }),
];
