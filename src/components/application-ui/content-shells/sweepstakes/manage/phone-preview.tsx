'use client';

import type { ConfirmationRcs } from '@/services/sweepstakes.service';
import { Box, Typography } from '@mui/material';
import { FALLBACK_BUTTON, FALLBACK_TITLE, fillSample } from './confirmation-model';

interface Props {
  message: ConfirmationRcs;
  /** Título que se usa si no se escribe uno: el nombre del sorteo. */
  sweepstakeName?: string;
}

/** El mensaje como lo vería una clienta de ejemplo en su teléfono. */
export default function PhonePreview({ message, sweepstakeName }: Props) {
  const text = fillSample(message.text);

  return (
    <Box
      component="aside"
      aria-label="Vista previa del mensaje"
      sx={{ position: { md: 'sticky' }, top: 16, width: '100%', maxWidth: 320, mx: { xs: 'auto', md: 0 } }}
    >
      <Typography sx={{ mb: 0.75, fontSize: 13.5, fontWeight: 700 }}>Así le llega</Typography>
      <Box
        sx={{
          p: 1.5,
          minHeight: 280,
          borderRadius: '28px',
          border: '8px solid',
          borderColor: 'divider',
          bgcolor: 'background.default',
        }}
      >
        <Typography sx={{ mb: 1.25, fontSize: 13, fontWeight: 700, textAlign: 'center' }}>
          Sweepstouch
        </Typography>
        <Box
          sx={{
            overflow: 'hidden',
            borderRadius: '14px',
            border: '1px solid',
            borderColor: 'divider',
            bgcolor: 'background.paper',
          }}
        >
          {message.imageUrl && (
            <Box
              component="img"
              src={message.imageUrl}
              alt=""
              sx={{ display: 'block', width: '100%', height: 140, objectFit: 'cover' }}
            />
          )}
          <Box sx={{ p: 1.5 }}>
            {message.imageUrl && (
              <Typography sx={{ mb: 0.5, fontSize: 14, fontWeight: 700, overflowWrap: 'anywhere' }}>
                {fillSample(message.title) || sweepstakeName || FALLBACK_TITLE}
              </Typography>
            )}
            <Typography
              sx={{
                fontSize: 13.5,
                whiteSpace: 'pre-wrap',
                overflowWrap: 'anywhere',
                color: text ? 'text.primary' : 'text.disabled',
              }}
            >
              {text || 'Aquí aparece tu mensaje'}
            </Typography>
          </Box>
          <Typography
            sx={{
              py: 1,
              borderTop: '1px solid',
              borderColor: 'divider',
              fontSize: 13.5,
              fontWeight: 700,
              textAlign: 'center',
              color: 'info.dark',
            }}
          >
            {fillSample(message.buttonText) || FALLBACK_BUTTON}
          </Typography>
        </Box>
      </Box>
      <Typography sx={{ mt: 1, fontSize: 12.5, color: 'text.secondary', lineHeight: 1.5 }}>
        Ana y sus códigos son un ejemplo: cada persona ve los suyos.
      </Typography>
    </Box>
  );
}
