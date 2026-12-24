'use client';

import { isVideoUrl } from '@/services/upload.service';
import Close from '@mui/icons-material/Close';
import { alpha, Box, Dialog, DialogContent, DialogTitle, IconButton, useTheme } from '@mui/material';
import { useAdsT } from './use-ads-t';

export interface PromoPreview {
  url: string;
  title: string;
}

interface Props {
  /** `null` = cerrado. */
  preview: PromoPreview | null;
  onClose: () => void;
}

/** Imagen o video del anuncio, en grande. */
export function PromoPreviewDialog({ preview, onClose }: Props) {
  const t = useAdsT();
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const url = preview?.url ?? '';
  const isVideo = isVideoUrl(url);

  return (
    <Dialog open={Boolean(preview)}
onClose={onClose}
maxWidth="sm"
fullWidth
PaperProps={{ sx: { borderRadius: 3 } }}>
      <DialogTitle sx={{ fontWeight: 700, fontSize: '1rem', pr: 6, pb: 1.5 }}>
        {preview?.title || t('Ad Preview')}
        <IconButton
          onClick={onClose}
          size="small"
          aria-label="Cerrar"
          sx={{ position: 'absolute', right: 12, top: 12, color: 'text.secondary', '&:hover': { bgcolor: 'action.hover' } }}
        >
          <Close fontSize="small" />
        </IconButton>
      </DialogTitle>
      <DialogContent sx={{ pt: 0 }}>
        <Box
          component={isVideo ? 'video' : 'img'}
          src={url}
          alt={preview?.title ?? ''}
          loading="lazy"
          controls={isVideo || undefined}
          muted
          playsInline
          sx={{
            width: '100%',
            // Reserva el alto antes de cargar: evita el salto del modal
            aspectRatio: '4 / 3',
            maxHeight: 560,
            objectFit: 'contain',
            borderRadius: 2,
            border: '1px solid',
            borderColor: 'divider',
            bgcolor: alpha(isDark ? theme.palette.common.white : theme.palette.common.black, 0.02),
            display: 'block',
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
