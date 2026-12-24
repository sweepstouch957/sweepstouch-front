'use client';

/**
 * Un producto que espera su fecha, como en el diseño: qué le pasa ese día (nuevo, cambia de
 * precio, ya está en la lista), su nombre y una línea con lo que va a ver el cliente. Tocarlo
 * abre la ficha para corregir nombre, precio o foto antes de que salga.
 */
import type { StoreProduct } from '@/services/circular';
import { cloudinaryThumb } from '@/utils/cloudinary';
import { alpha, Box } from '@mui/material';
import { memo } from 'react';
import { KIND_LABEL, upcomingKind, upcomingLine, type UpcomingKind } from './utils';

const KIND_COLOR: Record<UpcomingKind, string> = {
  new: 'success.dark',
  price: 'info.dark',
  same: 'text.secondary',
};

function UpcomingProductTile({
  product: p,
  onOpen,
}: {
  product: StoreProduct;
  onOpen: (p: StoreProduct) => void;
}) {
  const kind = upcomingKind(p);
  return (
    <Box
      component="button"
      type="button"
      onClick={() => onOpen(p)}
      aria-label={`Corregir ${p.name}`}
      sx={{
        minWidth: 0,
        display: 'flex',
        alignItems: 'center',
        gap: 1.25,
        textAlign: 'left',
        px: 1.5,
        py: 1.25,
        borderRadius: '14px',
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: 'background.paper',
        color: 'text.primary',
        fontFamily: 'inherit',
        cursor: 'pointer',
        transition: 'border-color .15s',
        '&:hover': { borderColor: 'primary.main' },
        '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main' },
        '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
      }}
    >
      {/* La foto chica: lo primero que se revisa es si ES el producto. */}
      <Box
        aria-hidden
        sx={{
          width: 44,
          height: 44,
          flexShrink: 0,
          borderRadius: '10px',
          overflow: 'hidden',
          display: 'grid',
          placeItems: 'center',
          bgcolor: (t) => (p.imageUrl ? t.palette.common.white : alpha(t.palette.warning.main, 0.12)),
          border: '1px solid',
          borderColor: 'divider',
          color: 'warning.dark',
          fontSize: 10.5,
          fontWeight: 700,
          lineHeight: 1.1,
          textAlign: 'center',
        }}
      >
        {p.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={cloudinaryThumb(p.imageUrl, 88, 88, 'fit')}
            alt=""
            loading="lazy"
            decoding="async"
            width={44}
            height={44}
            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
          />
        ) : (
          'Sin foto'
        )}
      </Box>
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Box sx={{ fontSize: 11.5, fontWeight: 700, color: KIND_COLOR[kind] }}>
          {KIND_LABEL[kind]}
        </Box>
        <Box
          sx={{
            fontSize: 14,
            fontWeight: 700,
            lineHeight: 1.3,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {p.name}
        </Box>
        <Box
          sx={{
            fontSize: 12.5,
            color: 'text.secondary',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {upcomingLine(p)}
        </Box>
      </Box>
    </Box>
  );
}

export default memo(UpcomingProductTile);
