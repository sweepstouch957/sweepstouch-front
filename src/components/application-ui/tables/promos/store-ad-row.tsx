'use client';

import type { Promo } from '@/services/promo.service';
import { isVideoUrl } from '@/services/upload.service';
import { Box, Button, Typography } from '@mui/material';
import { kitButton, StatusPill } from '../../content-shells/store-managment/panel-kit';
import { placeLabel, promoDateRange } from './constants';

type Tone = 'success' | 'info' | 'neutral';

/** El estado con las palabras del panel de tienda. */
const STATUS: Record<string, { label: string; tone: Tone }> = {
  in_progress: { label: 'Activo', tone: 'success' },
  active: { label: 'Activo', tone: 'success' },
  pending: { label: 'Programado', tone: 'info' },
  completed: { label: 'Terminado', tone: 'neutral' },
};

/** De dónde viene el anuncio: propio de la tienda o copiado del sorteo. */
export function adOrigin(promo: Pick<Promo, 'category' | 'sweepstakeId'>): string {
  if (promo.category !== 'generic') return 'De esta tienda';
  return promo.sweepstakeId?.name ? `De sorteo · ${promo.sweepstakeId.name}` : 'De sorteo';
}

interface Props {
  promo: Promo;
  onEdit: (promo: Promo) => void;
  onDelete: (id: string) => void;
  onPreview: (url: string, title: string) => void;
}

/**
 * Un anuncio en una fila: miniatura (imagen o video), qué es, cuándo corre y
 * las dos acciones. Compacta para que la lista entre sin hacer scroll.
 */
export function StoreAdRow({ promo, onEdit, onDelete, onPreview }: Props) {
  const title = promo.title || 'Sin título';
  const status = STATUS[promo.status] ?? { label: promo.status, tone: 'neutral' as Tone };
  const isVideo = isVideoUrl(promo.imageMobile);

  return (
    <Box
      component="li"
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 1.5,
        px: 2.25,
        py: 1.25,
        borderTop: '1px solid',
        borderColor: 'divider',
        '&:first-of-type': { borderTop: 0 },
      }}
    >
      <Box
        component="button"
        type="button"
        onClick={() => onPreview(promo.imageMobile, promo.title)}
        aria-label={`Ver «${title}» en grande`}
        sx={{
          width: 64,
          height: 48,
          p: 0,
          flexShrink: 0,
          overflow: 'hidden',
          borderRadius: '10px',
          border: '1px solid',
          borderColor: 'divider',
          bgcolor: 'action.hover',
          cursor: 'zoom-in',
          '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 },
        }}
      >
        <Box
          component={isVideo ? 'video' : 'img'}
          src={promo.imageMobile}
          alt=""
          loading="lazy"
          muted
          playsInline
          preload="metadata"
          sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
      </Box>

      <Box sx={{ flex: '999 1 220px', minWidth: 0 }}>
        <Typography
          component="h3"
          noWrap
          title={title}
          sx={{ m: 0, fontSize: 13.5, fontWeight: 700 }}
        >
          {title}
        </Typography>
        <Typography sx={{ fontSize: 12.5, color: 'text.secondary', lineHeight: 1.45 }}>
          {promoDateRange(promo.startDate, promo.endDate)} · {adOrigin(promo)}
        </Typography>
      </Box>

      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
        <StatusPill
          label={placeLabel(promo.type)}
          dot={false}
        />
        <StatusPill
          label={status.label}
          tone={status.tone}
        />
      </Box>

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, ml: 'auto' }}>
        <Button
          onClick={() => onEdit(promo)}
          aria-label={`Editar ${title}`}
          sx={{ ...kitButton.outline, minHeight: 36 }}
        >
          Editar
        </Button>
        <Button
          onClick={() => onDelete(promo._id)}
          aria-label={`Eliminar ${title}`}
          sx={{
            minHeight: 36,
            px: 1.25,
            borderRadius: '12px',
            fontSize: 13.5,
            fontWeight: 600,
            textTransform: 'none',
            color: 'error.main',
          }}
        >
          Eliminar
        </Button>
      </Box>
    </Box>
  );
}
