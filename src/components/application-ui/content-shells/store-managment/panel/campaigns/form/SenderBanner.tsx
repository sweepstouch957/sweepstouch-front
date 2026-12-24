'use client';

import { DEFAULT_INFOBIP_SENDER, SHORT_CODE } from '@/services/store.service';
import { Sms } from '@mui/icons-material';
import { alpha, Box, Typography } from '@mui/material';
import { PanelCard, StatusPill } from '../../../panel-kit';

/**
 * Franja de arriba: para qué tienda es la campaña y desde qué número sale. Decirlo acá evita la pregunta de
 * siempre antes de mandar a toda la base. El short code se prende en Store Info.
 */
export default function SenderBanner({
  storeName,
  phoneNumber,
  shortCode,
  missing,
  provider,
  campaignType,
}: {
  /** Para qué tienda es la campaña: lo primero que hay que ver antes de mandar. */
  storeName?: string;
  phoneNumber: string;
  shortCode: boolean;
  /** La tienda no tiene número asignado: no se puede enviar. */
  missing: boolean;
  provider: string;
  campaignType: string;
}) {
  // Lo que se sabe de verdad del remitente (no hay dato de "verificado" en la tienda).
  const senderKind = missing
    ? 'Sin número'
    : shortCode
      ? 'Short code'
      : phoneNumber === DEFAULT_INFOBIP_SENDER
        ? 'Número compartido'
        : 'Número de la tienda';

  return (
    <PanelCard
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 1.5,
        px: 2.25,
        py: 1.5,
        mb: 2,
      }}
    >
      <Box
        aria-hidden
        sx={{
          width: 34,
          height: 34,
          flexShrink: 0,
          display: 'grid',
          placeItems: 'center',
          borderRadius: '10px',
          color: 'primary.main',
          bgcolor: (t) => alpha(t.palette.primary.main, 0.12),
        }}
      >
        <Sms fontSize="small" />
      </Box>
      <Box sx={{ flex: '1 1 220px', minWidth: 0 }}>
        <Typography
          title={storeName}
          sx={{ fontSize: 15.5, fontWeight: 700, lineHeight: 1.3, overflowWrap: 'anywhere' }}
        >
          {storeName || 'Tienda'}
        </Typography>
        <Typography sx={{ fontSize: 13, fontWeight: 600, color: missing ? 'error.main' : 'text.primary' }}>
          {missing
            ? 'La tienda no tiene número asignado'
            : `Sale por ${shortCode ? `${SHORT_CODE} · short code` : phoneNumber}`}
        </Typography>
        <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>
          Proveedor: {provider} · Tipo: {campaignType}
          {shortCode ? ' · se cambia en Store Info' : ''}
        </Typography>
      </Box>
      <StatusPill
        label={senderKind}
        tone={missing ? 'error' : 'success'}
      />
    </PanelCard>
  );
}
