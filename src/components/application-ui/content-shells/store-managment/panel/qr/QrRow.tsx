'use client';

import QrCode2Rounded from '@mui/icons-material/QrCode2Rounded';
import { alpha, Box, Link as MuiLink, Skeleton, Typography, type Theme } from '@mui/material';
import { QRCodeSVG } from 'qrcode.react';
import type { ReactNode } from 'react';
import { StatusPill } from '../../panel-kit';
import { CopyLinkButton, displayLink } from './qr-parts';

export interface QrRowStatus {
  label: string;
  tone: 'neutral' | 'success' | 'warning' | 'error';
}

interface Props {
  name: string;
  /** Para qué sirve, en una línea. */
  use: ReactNode;
  /** Todavía no se sabe en qué estado está: se pinta el hueco, sin inventar nada. */
  loading?: boolean;
  status?: QrRowStatus;
  /** A dónde lleva el código. Se puede abrir y copiar. */
  link?: string;
  /** Qué decir cuando todavía no hay link. */
  emptyLink?: string;
  /** Aviso corto bajo el link (por qué hay que volver a generarlo, por ejemplo). */
  note?: string;
  /** El QR se dibuja acá mismo a partir de este link: no sale a ningún servicio de afuera. */
  qrValue?: string;
  /** O una imagen del QR que ya está en el navegador. */
  image?: string;
  /** Abre el QR en grande con sus datos. */
  onOpen?: () => void;
  /** La acción de la fila: descargar, generar, reintentar… */
  action?: ReactNode;
}

const thumbSx = {
  width: 72,
  height: 72,
  p: 0,
  borderRadius: '12px',
  border: '1px solid',
  borderColor: 'divider',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  overflow: 'hidden',
  lineHeight: 0,
} as const;

function QrThumb({ name, qrValue, image, onOpen }: Pick<Props, 'name' | 'qrValue' | 'image' | 'onOpen'>) {
  const ready = Boolean(image || qrValue);
  const drawing = image ? (
    <Box
      component="img"
      src={image}
      alt={`QR de ${name}`}
      sx={{ width: 60, height: 60, objectFit: 'contain' }}
    />
  ) : qrValue ? (
    <QRCodeSVG
      value={qrValue}
      size={56}
      title={`QR de ${name}`}
    />
  ) : (
    <QrCode2Rounded
      aria-hidden
      sx={{ fontSize: 38, color: 'text.disabled' }}
    />
  );
  // Un QR siempre va sobre blanco (así se escanea); el hueco, sobre gris muy claro.
  const bgcolor = ready ? 'common.white' : (theme: Theme) => alpha(theme.palette.text.primary, 0.03);

  if (!onOpen || !ready) return <Box sx={{ ...thumbSx, bgcolor }}>{drawing}</Box>;

  return (
    <Box
      component="button"
      type="button"
      onClick={onOpen}
      aria-label={`Ver en grande: ${name}`}
      title="Ver en grande"
      sx={{
        ...thumbSx,
        bgcolor,
        cursor: 'pointer',
        '&:hover': { borderColor: 'primary.main' },
        '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 },
      }}
    >
      {drawing}
    </Box>
  );
}

/**
 * Una fila de «Links y QR»: el código en chico, cómo se llama, en qué estado
 * está, para qué sirve, a dónde lleva y qué se puede hacer con él.
 */
export function QrRow({
  name,
  use,
  loading = false,
  status,
  link,
  emptyLink,
  note,
  qrValue,
  image,
  onOpen,
  action,
}: Props) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 2,
        px: 2.5,
        py: 2,
        borderBottom: '1px solid',
        borderColor: 'divider',
      }}
    >
      {loading ? (
        <Skeleton
          variant="rounded"
          width={72}
          height={72}
          sx={{ borderRadius: '12px', flexShrink: 0 }}
        />
      ) : (
        <QrThumb
          name={name}
          qrValue={qrValue}
          image={image}
          onOpen={onOpen}
        />
      )}

      <Box sx={{ flex: '999 1 300px', minWidth: 0 }}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.25 }}>
          <Typography
            component="h2"
            sx={{ m: 0, fontSize: 14.5, fontWeight: 700 }}
          >
            {name}
          </Typography>
          {!loading && status && (
            <StatusPill
              label={status.label}
              tone={status.tone}
            />
          )}
        </Box>
        <Typography sx={{ fontSize: 12.5, color: 'text.secondary', mt: 0.25 }}>{use}</Typography>

        {loading ? (
          <Skeleton
            variant="text"
            width={240}
            sx={{ fontSize: 13, mt: 0.75, maxWidth: '100%' }}
          />
        ) : link ? (
          <MuiLink
            href={link}
            target="_blank"
            rel="noopener noreferrer"
            underline="hover"
            color="text.primary"
            title="Abrir en otra pestaña"
            sx={{
              display: 'inline-block',
              fontSize: 13,
              fontWeight: 600,
              mt: 0.75,
              overflowWrap: 'anywhere',
            }}
          >
            {displayLink(link)}
          </MuiLink>
        ) : (
          emptyLink && (
            <Typography sx={{ fontSize: 13, fontWeight: 600, color: 'text.secondary', mt: 0.75 }}>
              {emptyLink}
            </Typography>
          )
        )}

        {!loading && note && (
          <Typography sx={{ fontSize: 12.5, color: 'warning.dark', mt: 0.5, lineHeight: 1.45 }}>
            {note}
          </Typography>
        )}
      </Box>

      {!loading && (link || action) && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          {link && <CopyLinkButton value={link} />}
          {action}
        </Box>
      )}
    </Box>
  );
}
