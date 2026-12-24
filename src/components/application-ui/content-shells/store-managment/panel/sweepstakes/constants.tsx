import type { RangePickerValue } from '@/components/base/range-picker-field';
import type { ExportedParticipant } from '@/services/sweepstakes.service';
import CellTowerRounded from '@mui/icons-material/CellTowerRounded';
import GroupAddRounded from '@mui/icons-material/GroupAddRounded';
import PersonAddRounded from '@mui/icons-material/PersonAddRounded';
import QrCode2Rounded from '@mui/icons-material/QrCode2Rounded';
import RocketLaunchRounded from '@mui/icons-material/RocketLaunchRounded';
import WifiRounded from '@mui/icons-material/WifiRounded';
import type { Theme } from '@mui/material/styles';
import { format } from 'date-fns';
import type { ReactElement } from 'react';

/* ══════════ Métodos de registro ══════════ */

export type MethodFilter = 'all' | 'qr' | 'web' | 'tablet' | 'promotor' | 'referral' | 'pinpad';

export const METHOD_OPTIONS: { value: Exclude<MethodFilter, 'all'>; label: string }[] = [
  { value: 'qr', label: 'QR' },
  { value: 'web', label: 'Web' },
  { value: 'tablet', label: 'Tablet' },
  { value: 'promotor', label: 'Promotoras' },
  { value: 'referral', label: 'Referidos' },
  { value: 'pinpad', label: 'Pinpad' },
];

const METHOD_LABELS: Record<string, string> = Object.fromEntries(
  METHOD_OPTIONS.map((o) => [o.value, o.label])
);

/** Nombre legible del método; lo que no se conoce se muestra tal cual llega. */
export const methodLabel = (method?: string | null) =>
  method ? METHOD_LABELS[method] ?? method : '—';

export const METHOD_ICONS: Record<string, ReactElement> = {
  qr: <QrCode2Rounded fontSize="small" />,
  web: <WifiRounded fontSize="small" />,
  tablet: <CellTowerRounded fontSize="small" />,
  promotor: <GroupAddRounded fontSize="small" />,
  referral: <RocketLaunchRounded fontSize="small" />,
  pinpad: <PersonAddRounded fontSize="small" />,
};

export const methodColors = (theme: Theme): Record<string, string> => ({
  qr: theme.palette.primary.main,
  web: theme.palette.info.main,
  tablet: theme.palette.warning.main,
  promotor: theme.palette.success.main,
  referral: theme.palette.error.main,
  pinpad: theme.palette.primary.dark,
});

/* ══════════ Fechas ══════════ */

/** Fecha de hoy (YYYY-MM-DD) en la hora de las tiendas, no en UTC. */
export const nyToday = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date());

/** YYYY-MM-DD del día local de una fecha guardada. */
export const toLocalYmd = (value: string | Date) => format(new Date(value), 'yyyy-MM-dd');

/**
 * Rango de días → instantes para el backend. El fin va al último milisegundo del
 * día: mandado como `YYYY-MM-DD` el backend lo leía como las 00:00 y dejaba fuera
 * el día completo (el reporte nunca contaba hoy).
 */
export const dayRangeToIso = ({ startYmd, endYmd }: RangePickerValue) => ({
  startDate: startYmd ? new Date(`${startYmd}T00:00:00`).toISOString() : undefined,
  endDate: endYmd ? new Date(`${endYmd}T23:59:59.999`).toISOString() : undefined,
});

/* ══════════ Tipos de la vista ══════════ */

/** Fila de "Últimas participaciones" (el service la entrega sin tipar). */
export interface RecentParticipation {
  id?: string;
  participantNumber?: number | null;
  customerId?: string | null;
  customer?: { phone?: string } | null;
  method?: string | null;
  isNewUser?: boolean;
  registeredAt?: string;
}

export interface MethodCount {
  method: string;
  count: number;
}

export interface DailyPoint {
  label: string;
  total: number;
  /** Sin dato cuando se filtra por método: el backend no separa nuevos por método. */
  newUsers: number | null;
}

/* ══════════ CSV ══════════ */

const csvCell = (value: unknown) => `"${String(value ?? '').replace(/"/g, '""')}"`;

export function participantsToCsv(rows: ExportedParticipant[]): string {
  const headers = ['#', 'Teléfono', 'Método', 'Tipo usuario', 'Cupón', 'Fecha registro'];
  const lines = rows.map((r, i) =>
    [
      i + 1,
      r.phone || '',
      methodLabel(r.method),
      r.isNewUser ? 'Nuevo' : 'Existente',
      r.coupon || 'N/A',
      r.registeredAt ? format(new Date(r.registeredAt), 'dd/MM/yyyy HH:mm') : '',
    ]
      .map(csvCell)
      .join(',')
  );
  return [headers.map(csvCell).join(','), ...lines].join('\n');
}

export function downloadCsv(csv: string, filename: string) {
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
