'use client';

import PreviewPhone from '@/components/application-ui/dialogs/preview/preview-phone';
import { alpha, Box, Chip, Typography } from '@mui/material';
import type { QuickSource } from './quick-campaign-domain';
import { useQuickDraft } from './use-quick-campaign';

/** Vista previa en vivo del mensaje (sólo en pantallas anchas). */
export default function QuickPreviewPane({ last }: { last: QuickSource | null }) {
  const { content, image } = useQuickDraft(last);

  return (
    <Box
      sx={{
        flex: '0 0 45%',
        maxWidth: '45%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2,
        p: 4,
        position: 'relative',
        overflow: 'hidden',
        bgcolor: 'background.default',
      }}
    >
      <Box
        sx={{
          position: 'absolute',
          width: 380,
          height: 380,
          borderRadius: '50%',
          background: (t) =>
            `radial-gradient(circle, ${alpha(
              t.palette.primary.main,
              t.palette.mode === 'dark' ? 0.07 : 0.04
            )} 0%, transparent 70%)`,
          pointerEvents: 'none',
        }}
      />

      <Typography
        variant="overline"
        sx={{ fontSize: 9, letterSpacing: 2, color: 'text.disabled', position: 'relative' }}
      >
        Vista previa en tiempo real
      </Typography>

      <Box sx={{ width: '100%', maxWidth: 240, position: 'relative' }}>
        <PreviewPhone
          content={content}
          image={image}
          fontSize={11}
        />
      </Box>

      <Chip
        label={`${content.length} caracteres · ${image ? 'MMS' : 'SMS'}`}
        size="small"
        variant="outlined"
        color={content.length > 160 ? 'warning' : 'default'}
        sx={{ fontSize: 10, position: 'relative' }}
      />
    </Box>
  );
}
