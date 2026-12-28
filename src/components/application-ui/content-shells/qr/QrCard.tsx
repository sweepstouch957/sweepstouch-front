'use client';

import { Box, Button, Link, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { kitButton, PanelCard, StatusPill } from '../store-managment/panel-kit';
import { CopyLinkButton, displayLink, rowActionSx } from '../store-managment/panel/qr/qr-parts';

/** Las cards de «Códigos QR»: todas iguales, tantas por fila como entren. */
export function QrCardGrid({ children }: { children: ReactNode }) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 270px), 1fr))',
        gap: 2,
      }}
    >
      {children}
    </Box>
  );
}

const clamp = (lines: number) =>
  ({
    display: '-webkit-box',
    WebkitBoxOrient: 'vertical',
    WebkitLineClamp: lines,
    overflow: 'hidden',
  }) as const;

/** Un código QR: de qué tienda es, el código, a dónde lleva y sus dos acciones. */
export function QrCard({
  name,
  tag,
  detail,
  link,
  meta,
  emptyText,
  onDownload,
  children,
}: {
  name: string;
  /** Tipo de QR, cuando en la misma lista hay más de uno. */
  tag?: { label: string; tone: 'neutral' | 'success' };
  /** Segunda línea: el nombre del sorteo, por ejemplo. */
  detail?: string;
  link?: string;
  meta?: string;
  /** Qué decir cuando no hay código que mostrar. */
  emptyText?: string;
  onDownload?: () => void;
  /** El dibujo del QR. */
  children?: ReactNode;
}) {
  return (
    <PanelCard sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1.5, minWidth: 0 }}>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          {/* Siempre el alto de dos líneas: así los QR de una fila quedan parejos. */}
          <Typography
            component="h2"
            title={name}
            sx={{ ...clamp(2), m: 0, fontSize: 14, fontWeight: 700, lineHeight: 1.35, minHeight: '2.7em' }}
          >
            {name}
          </Typography>
          {detail && (
            <Typography noWrap title={detail} sx={{ mt: 0.25, fontSize: 12.5, color: 'text.secondary' }}>
              {detail}
            </Typography>
          )}
        </Box>
        {tag && (
          <Box sx={{ flexShrink: 0 }}>
            <StatusPill label={tag.label} tone={tag.tone} />
          </Box>
        )}
      </Box>

      {children ? (
        // Un QR siempre va sobre blanco: así se escanea, también en modo oscuro.
        <Box
          sx={{
            mt: 'auto',
            display: 'grid',
            placeItems: 'center',
            height: 184,
            borderRadius: '12px',
            border: '1px solid',
            borderColor: 'divider',
            bgcolor: 'common.white',
            lineHeight: 0,
          }}
        >
          {children}
        </Box>
      ) : (
        <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>{emptyText}</Typography>
      )}

      {link && (
        <Box sx={{ minWidth: 0 }}>
          <Link
            href={link}
            target="_blank"
            rel="noopener noreferrer"
            underline="hover"
            color="text.primary"
            title={link}
            noWrap
            sx={{ display: 'block', fontSize: 12.5, fontWeight: 600 }}
          >
            {displayLink(link)}
          </Link>
          {meta && <Typography sx={{ mt: 0.25, fontSize: 12, color: 'text.secondary' }}>{meta}</Typography>}
        </Box>
      )}

      {link && (
        <Box sx={{ display: 'flex', gap: 1, '& > *': { flex: 1, minWidth: 0, whiteSpace: 'nowrap', px: 1 } }}>
          <CopyLinkButton value={link} />
          {onDownload && (
            <Button onClick={onDownload} sx={{ ...kitButton.outline, ...rowActionSx }}>
              Descargar QR
            </Button>
          )}
        </Box>
      )}
    </PanelCard>
  );
}
