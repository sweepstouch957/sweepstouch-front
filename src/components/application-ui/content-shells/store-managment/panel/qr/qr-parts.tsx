'use client';

import { fetchQrFileBlob, type QrImage } from '@/services/qr.service';
import { alpha, Button, type Theme } from '@mui/material';
import toast from 'react-hot-toast';
import { kitButton } from '../../panel-kit';

/* ─── Dominio ─────────────────────────────────────────────────────────────── */

export type QrCardKind = 'store' | 'welcome' | 'sweepstake';

/** Lo que comparten el QR de tienda y el de sorteo: alcanza para pintar la fila y la vista previa. */
export interface QrDoc {
  slug: string;
  link: string;
  qr: QrImage;
  updatedAt: string;
  /** Sólo el QR de sorteo. */
  baseLink?: string;
}

/** Nombre, para qué sirve y prefijo del archivo de cada QR que se genera y se guarda. */
export const QR_CARDS: Record<QrCardKind, { title: string; use: string; filePrefix: string }> = {
  store: {
    title: 'Registro en la tienda',
    use: 'Para el póster y el mostrador. Lleva al formulario del sorteo.',
    filePrefix: 'store',
  },
  sweepstake: {
    title: 'Sorteo activo',
    use: 'El QR del sorteo que corre hoy. Cambia solo cuando cambias de sorteo.',
    filePrefix: 'sweepstake',
  },
  welcome: {
    title: 'Postal de bienvenida',
    use: 'Para las postales impresas que se reparten en la zona.',
    filePrefix: 'welcome',
  },
};

export const qrImageUrl = (doc?: QrDoc | null): string | undefined =>
  doc ? doc.qr.secureUrl || (doc.qr as QrImage & { url?: string }).url : undefined;

/** Mismo nombre de archivo desde la fila, la vista previa y «Descargar todos». */
export function qrFileName(kind: QrCardKind, doc: QrDoc): string {
  const ext = String(doc.qr.format || 'png').toLowerCase() === 'svg' ? 'svg' : 'png';
  return `${QR_CARDS[kind].filePrefix}-${doc.slug}.${ext}`;
}

export function formatQrDate(value?: string | Date): string {
  if (!value) return '—';
  return new Date(value).toLocaleString('es', { dateStyle: 'medium', timeStyle: 'short' });
}

/** El backend guarda el peso del archivo en bytes. */
export function formatFileSize(bytes?: number): string | undefined {
  if (!bytes) return undefined;
  return bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`;
}

/** El link como se lee en un cartel: sin el `https://`. */
export const displayLink = (href: string) => href.replace(/^https?:\/\//, '');

/* ─── Descargas ───────────────────────────────────────────────────────────── */

/** Baja al equipo algo que ya está en el navegador (un `blob:` o un `data:`). */
export function saveLocalFile(href: string, filename: string) {
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/** Descarga un archivo remoto; si el navegador no deja leerlo, lo abre en otra pestaña. */
export async function downloadRemoteFile(url: string, filename: string) {
  try {
    const objectUrl = URL.createObjectURL(await fetchQrFileBlob(url));
    saveLocalFile(objectUrl, filename);
    URL.revokeObjectURL(objectUrl);
  } catch {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}

/** PNG de un QR dibujado en el navegador (`QRCodeCanvas`). */
export function downloadCanvasPng(canvas: HTMLCanvasElement, filename: string) {
  saveLocalFile(canvas.toDataURL('image/png'), filename);
}

/* ─── Piezas ──────────────────────────────────────────────────────────────── */

/** La acción propia de cada fila: rosa suave, para no competir con «Descargar todos». */
export const rowActionSx = {
  ...kitButton.outline,
  borderColor: 'transparent',
  fontWeight: 700,
  color: 'primary.main',
  bgcolor: (theme: Theme) => alpha(theme.palette.primary.main, 0.1),
  '&:hover': {
    borderColor: 'transparent',
    bgcolor: (theme: Theme) => alpha(theme.palette.primary.main, 0.18),
  },
} as const;

export function CopyLinkButton({ value }: { value: string }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success('Link copiado');
    } catch {
      toast.error('No se pudo copiar. Selecciona el link y cópialo a mano.');
    }
  };

  return (
    <Button
      onClick={copy}
      sx={kitButton.outline}
    >
      Copiar link
    </Button>
  );
}
