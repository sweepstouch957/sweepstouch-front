/** Descarga filas como CSV. Lleva BOM para que Excel respete acentos y la ñ. */
export function downloadCsv(
  filename: string,
  head: string[],
  rows: (string | number | null | undefined)[][]
) {
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = '﻿' + [head, ...rows].map((r) => r.map(esc).join(',')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}
