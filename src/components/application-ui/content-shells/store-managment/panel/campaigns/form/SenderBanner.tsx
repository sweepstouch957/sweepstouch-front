'use client';

import { DEFAULT_INFOBIP_SENDER, SHORT_CODE } from '@/services/store.service';
import { Sms } from '@mui/icons-material';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import { alpha, Avatar, Box, Chip, Paper, Typography } from '@mui/material';

/**
 * Franja de arriba: desde qué número sale la campaña. Decirlo acá evita la pregunta de
 * siempre antes de mandar a toda la base. El short code se prende en Store Info.
 */
export default function SenderBanner({
  phoneNumber,
  shortCode,
  missing,
  provider,
  campaignType,
}: {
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
    <Paper
      elevation={0}
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 1.5,
        px: { xs: 2, sm: 2.5 },
        py: 2,
        mb: 3,
        borderRadius: 2,
        bgcolor: 'text.primary',
        color: 'background.paper',
      }}
    >
      <Avatar sx={{ bgcolor: 'primary.main', color: 'primary.contrastText' }}>
        <Sms />
      </Avatar>
      <Box sx={{ flex: '1 1 220px', minWidth: 0 }}>
        <Typography
          variant="subtitle1"
          fontWeight={800}
          noWrap
        >
          {missing
            ? 'La tienda no tiene número asignado'
            : `Sale por ${shortCode ? `${SHORT_CODE} · short code` : phoneNumber}`}
        </Typography>
        <Typography
          variant="caption"
          sx={{
            opacity: 0.75,
            letterSpacing: '.06em',
            textTransform: 'uppercase',
            fontWeight: 600,
          }}
        >
          Proveedor: {provider} · Tipo: {campaignType}
          {shortCode ? ' · se cambia en Store Info' : ''}
        </Typography>
      </Box>
      <Chip
        size="small"
        icon={missing ? <ErrorOutlineIcon /> : <CheckRoundedIcon />}
        label={senderKind}
        sx={{
          flexShrink: 0,
          fontWeight: 700,
          color: 'inherit',
          bgcolor: (t) => alpha(t.palette.background.paper, 0.14),
          '& .MuiChip-icon': { color: 'inherit' },
        }}
      />
    </Paper>
  );
}
