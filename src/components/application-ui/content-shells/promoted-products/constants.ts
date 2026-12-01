// Formatos, colores y utilidades compartidas del reporte "Productos promocionados".

export const num = (n: number) => Number(n || 0).toLocaleString('es');

/** "2026-01" → "ene 26" */
export const monthLabel = (m: string) =>
  new Date(`${m}-15T12:00:00Z`).toLocaleDateString('es', {
    month: 'short',
    year: '2-digit',
    timeZone: 'UTC',
  });

/** "2026-10-31" → "31 oct" (los días llegan como texto: se formatean en UTC para no correrlos). */
export const dayShort = (d: string) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString('es', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });

export const dayLong = (d: string) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString('es', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

export const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

/**
 * Series categóricas (identidad): los 3 primeros slots — azul, naranja, aqua — validados para
 * daltonismo en claro y oscuro. En claro naranja y aqua tienen poco contraste con el fondo:
 * siempre van con leyenda y con la tabla como respaldo.
 */
export const SERIES = {
  light: ['#257de0', '#f47230', '#00b894'],
  dark: ['#338ced', '#e76624', '#00a888'],
} as const;

/**
 * Rampa secuencial (magnitud) de un solo tono, de menos a más. `ink` es el color del texto
 * encima de cada paso. En oscuro la rampa va de oscuro a claro para despegarse del fondo.
 */
export const HEAT = {
  light: [
    { bg: '#84b9f3', ink: '#191919' },
    { bg: '#519ced', ink: '#191919' },
    { bg: '#257de0', ink: '#ffffff' },
    { bg: '#1b64be', ink: '#ffffff' },
    { bg: '#0e3d7e', ink: '#ffffff' },
  ],
  dark: [
    { bg: '#1757ac', ink: '#ffffff' },
    { bg: '#2370cd', ink: '#ffffff' },
    { bg: '#338ced', ink: '#191919' },
    { bg: '#6aabf1', ink: '#191919' },
    { bg: '#b6d5f8', ink: '#191919' },
  ],
} as const;

export const OCCASION_LABEL: Record<string, string> = {
  feriado: 'Feriado',
  festividad: 'Festividad',
  cultural: 'Cultural hispana',
  comercial: 'Comercial',
};

/** Descarga filas como CSV (con BOM para que Excel respete acentos). */
export function downloadCsv(
  filename: string,
  head: string[],
  rows: (string | number | undefined)[][]
) {
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = '﻿' + [head, ...rows].map((r) => r.map(esc).join(',')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}
