'use client';

import * as React from 'react';
import toast from 'react-hot-toast';
import {
  CheckRounded,
  ContentCopyRounded,
  OpenInNewRounded,
  QrCode2Rounded,
} from '@mui/icons-material';
import {
  alpha,
  Box,
  Chip,
  IconButton,
  Paper,
  Skeleton,
  Stack,
  Tooltip,
  Typography,
  useTheme,
  type Theme,
} from '@mui/material';
import { fetchQrFileBlob, type QrImage } from '@/services/qr.service';
import type { SemanticRole } from '@/theme/semantic';

/* ─── Dominio ─────────────────────────────────────────────────────────────── */

export type QrCardKind = 'store' | 'welcome' | 'sweepstake';

/** Lo que comparten el QR de tienda y el de sorteo: alcanza para pintar tarjeta y vista previa. */
export interface QrDoc {
  slug: string;
  link: string;
  qr: QrImage;
  updatedAt: string;
  /** Sólo el QR de sorteo. */
  baseLink?: string;
}

/** Título, color y prefijo del archivo de cada QR generado. Un solo lugar para tarjeta y vista previa. */
export const QR_CARDS: Record<QrCardKind, { title: string; role: SemanticRole; filePrefix: string }> = {
  store: { title: 'QR genérico de la tienda', role: 'primary', filePrefix: 'store' },
  welcome: { title: 'QR para postcards', role: 'secondary', filePrefix: 'welcome' },
  sweepstake: { title: 'QR del sorteo activo', role: 'success', filePrefix: 'sweepstake' },
};

export const RASPA_ROLE: SemanticRole = 'warning';

export const qrImageUrl = (doc?: QrDoc | null): string | undefined =>
  doc ? doc.qr.secureUrl || (doc.qr as QrImage & { url?: string }).url : undefined;

/** Mismo nombre de archivo desde la tarjeta y desde la vista previa. */
export function qrFileName(kind: QrCardKind, doc: QrDoc): string {
  const ext = String(doc.qr.format || 'png').toLowerCase() === 'svg' ? 'svg' : 'png';
  return `${QR_CARDS[kind].filePrefix}-${doc.slug}.${ext}`;
}

export function roleGradient(theme: Theme, role: SemanticRole): string {
  const { dark, main } = theme.palette[role];
  return theme.palette.mode === 'dark'
    ? `linear-gradient(135deg, ${alpha(dark, 0.9)} 0%, ${alpha(main, 0.65)} 100%)`
    : `linear-gradient(135deg, ${dark} 0%, ${main} 100%)`;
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

/** Descarga un archivo remoto; si el navegador no deja leerlo, lo abre en otra pestaña. */
export async function downloadRemoteFile(url: string, filename: string) {
  try {
    const blob = await fetchQrFileBlob(url);
    const objectUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objectUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(objectUrl);
  } catch {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}

/* ─── Piezas ──────────────────────────────────────────────────────────────── */

export const qrCardSx = {
  borderRadius: 3,
  overflow: 'hidden',
  height: '100%',
  display: 'flex',
  flexDirection: 'column',
} as const;

export function CopyButton({ value }: { value?: string }) {
  const [copied, setCopied] = React.useState(false);
  if (!value) return null;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error('No se pudo copiar. Selecciona el texto y cópialo a mano.');
    }
  };

  return (
    <Tooltip title={copied ? 'Copiado' : 'Copiar'}>
      <IconButton
        size="small"
        onClick={copy}
        aria-label="Copiar"
        sx={{ color: copied ? 'success.main' : 'action.active' }}
      >
        {copied ? <CheckRounded fontSize="inherit" /> : <ContentCopyRounded fontSize="inherit" />}
      </IconButton>
    </Tooltip>
  );
}

export function LinkChip({ href }: { href?: string }) {
  if (!href) return null;
  const short = href.replace(/^https?:\/\//, '').slice(0, 48) + (href.length > 55 ? '…' : '');
  return (
    <Stack direction="row"
alignItems="center"
spacing={0.5}>
      <Chip
        label={short}
        size="small"
        component="a"
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        clickable
        icon={<OpenInNewRounded style={{ fontSize: 12 }} />}
        sx={{ fontFamily: 'monospace', fontSize: 11, maxWidth: '100%' }}
      />
      <CopyButton value={href} />
    </Stack>
  );
}

/** «URL destino» + link con copiar. */
export function LinkField({ href }: { href?: string }) {
  return (
    <Stack spacing={0.75}
mb={2}>
      <Typography
        variant="caption"
        fontWeight={600}
        color="text.secondary"
        textTransform="uppercase"
        letterSpacing={0.6}
      >
        URL destino
      </Typography>
      <LinkChip href={href} />
    </Stack>
  );
}

export function QrFrame({ src, loading, role }: { src?: string; loading?: boolean; role: SemanticRole }) {
  const theme = useTheme();
  return (
    <Box
      sx={{
        position: 'relative',
        mx: 'auto',
        width: { xs: '100%', sm: 220 },
        aspectRatio: '1 / 1',
        borderRadius: 3,
        overflow: 'hidden',
        border: `3px solid ${alpha(theme.palette[role].main, 0.25)}`,
        bgcolor: theme.palette.mode === 'dark' ? 'grey.900' : 'common.white',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {loading ? (
        <Skeleton variant="rectangular"
width="100%"
height="100%" />
      ) : src ? (
        <Box
          component="img"
          src={src}
          alt="Código QR"
          loading="lazy"
          sx={{ width: '100%', height: '100%', objectFit: 'contain', p: 1.5 }}
        />
      ) : (
        <Stack alignItems="center"
spacing={1}
sx={{ color: 'text.disabled', p: 2 }}>
          <QrCode2Rounded sx={{ fontSize: 48, opacity: 0.3 }} />
          <Typography variant="caption"
textAlign="center">
            Sin imagen
          </Typography>
        </Stack>
      )}
    </Box>
  );
}

export function BannerBadge({ label }: { label: string }) {
  return (
    <Chip
      label={label}
      size="small"
      sx={(theme) => ({
        bgcolor: alpha(theme.palette.common.white, 0.2),
        color: 'common.white',
        fontWeight: 600,
        fontSize: 11,
      })}
    />
  );
}

export function CardBanner({
  label,
  role,
  badge,
}: {
  label: string;
  role: SemanticRole;
  badge?: React.ReactNode;
}) {
  return (
    <Box
      sx={(theme) => ({
        background: roleGradient(theme, role),
        px: 2.5,
        py: 2,
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
      })}
    >
      <Box
        sx={(theme) => ({
          width: 38,
          height: 38,
          borderRadius: 2,
          bgcolor: alpha(theme.palette.common.white, 0.18),
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'common.white',
          flexShrink: 0,
        })}
      >
        <QrCode2Rounded sx={{ fontSize: 20 }} />
      </Box>
      <Typography variant="subtitle2"
fontWeight={700}
color="common.white"
noWrap
flex={1}
minWidth={0}>
        {label}
      </Typography>
      {badge}
    </Box>
  );
}

export function MetaRow({ label, value }: { label: string; value?: React.ReactNode }) {
  return (
    <Stack direction="row"
spacing={1}
alignItems="baseline">
      <Typography variant="caption"
color="text.disabled"
sx={{ minWidth: 80, flexShrink: 0 }}>
        {label}
      </Typography>
      <Typography variant="caption"
color="text.secondary"
sx={{ wordBreak: 'break-all' }}>
        {value ?? '—'}
      </Typography>
    </Stack>
  );
}

export function SkeletonQrCard() {
  return (
    <Paper variant="outlined"
sx={{ borderRadius: 3, overflow: 'hidden' }}>
      <Skeleton variant="rectangular"
height={72} />
      <Box p={2.5}>
        <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}>
          <Skeleton variant="rectangular"
width={220}
height={220}
sx={{ borderRadius: 2 }} />
        </Box>
        <Stack spacing={1.2}>
          <Skeleton variant="text"
height={18} />
          <Skeleton variant="text"
height={18}
width="75%" />
          <Skeleton variant="text"
height={18}
width="55%" />
        </Stack>
      </Box>
    </Paper>
  );
}

/** Tarjeta sin QR que mostrar: no hay sorteo activo, o no se pudo consultar. */
export function QrMessageCard({
  title,
  role,
  badge,
  heading,
  text,
  action,
}: {
  title: string;
  role: SemanticRole;
  badge: string;
  heading: string;
  text: string;
  action?: React.ReactNode;
}) {
  return (
    <Paper variant="outlined"
sx={qrCardSx}>
      <CardBanner label={title}
role={role}
badge={<BannerBadge label={badge} />} />
      <Stack p={3}
flex={1}
alignItems="center"
justifyContent="center"
spacing={1}>
        <QrCode2Rounded sx={{ fontSize: 56, color: 'text.disabled', opacity: 0.5 }} />
        <Typography variant="subtitle2"
color="text.secondary"
textAlign="center">
          {heading}
        </Typography>
        <Typography variant="caption"
color="text.disabled"
textAlign="center">
          {text}
        </Typography>
        {action}
      </Stack>
    </Paper>
  );
}
