'use client';

import type { NearbyPromoter } from '@/services/promotor.service';
import type { Store } from '@/services/store.service';
import { tint, tintBorder } from '@/theme/semantic';
import { cloudinaryThumb } from '@/utils/cloudinary';
import { Avatar, Box } from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import { memo } from 'react';
import { audienceRole, formatCount } from './audience';

const PLACEHOLDER_IMAGE =
  'https://res.cloudinary.com/proyectos-personales/image/upload/v1679455472/woocommerce-placeholder-600x600_xo2kmv.png';

// Los marcadores van memoizados: al mover el mapa o elegir una tienda sólo se
// repintan los dos afectados, no los más de 500.

/** Varias tiendas cercanas juntas en un solo círculo con su cantidad. */
export function ClusterMarker({ count }: { count: number }) {
  return (
    <Box
      sx={{
        width: 32,
        height: 32,
        borderRadius: '50%',
        bgcolor: 'primary.main',
        color: 'primary.contrastText',
        border: '2px solid',
        borderColor: 'background.paper',
        display: 'grid',
        placeItems: 'center',
        fontSize: 12,
        fontWeight: 700,
        boxShadow: 2,
      }}
    >
      {count}
    </Box>
  );
}

type StoreMarkerProps = {
  store: Store;
  isSelected: boolean;
  onSelect: (store: Store) => void;
};

/** Logo de la tienda con sus clientes debajo; el color sale del tramo de clientes. */
export const StoreMarker = memo(function StoreMarker({
  store,
  isSelected,
  onSelect,
}: StoreMarkerProps) {
  const theme = useTheme();
  const customers = store.customerCount || 0;
  const color = theme.palette[audienceRole(customers)].main;
  const ring = isSelected ? theme.palette.primary.main : color;
  const size = isSelected ? 42 : 36;

  return (
    <Box
      onClick={() => onSelect(store)}
      sx={{ textAlign: 'center', cursor: 'pointer' }}
    >
      <Avatar
        src={cloudinaryThumb(store.image, 42, 42) || PLACEHOLDER_IMAGE}
        alt={store.name}
        sx={{
          width: size,
          height: size,
          mx: 'auto',
          mb: '2px',
          border: `${isSelected ? 3 : 2}px solid ${ring}`,
          boxShadow: isSelected ? `0 0 0 4px ${alpha(theme.palette.primary.main, 0.22)}` : 2,
          opacity: store.active === false ? 0.45 : 1,
          transition: 'all 0.15s ease',
        }}
      />
      <Box
        sx={{
          display: 'inline-block',
          minWidth: 50,
          px: 1,
          py: '2px',
          borderRadius: '8px',
          bgcolor: color,
          color: theme.palette.getContrastText(color),
          fontSize: 10.5,
          fontWeight: 600,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {formatCount(customers)}
      </Box>
    </Box>
  );
});

type PromoterMarkerProps = {
  promoter: NearbyPromoter;
  isHighlighted: boolean;
  onSelect: (promoter: NearbyPromoter) => void;
};

/** Foto de la promotora con su nombre; verde si está en línea, rosa si es la buscada. */
export const PromoterMarker = memo(function PromoterMarker({
  promoter,
  isHighlighted,
  onSelect,
}: PromoterMarkerProps) {
  const theme = useTheme();
  const { primary, success } = theme.palette;
  const online = Boolean(promoter.isOnline);
  const size = isHighlighted ? 42 : 34;

  // Borde, sombra y etiqueta cambian juntos según el estado: buscada, en línea o sin conexión.
  const look = isHighlighted
    ? {
        border: `3px solid ${primary.main}`,
        shadow: `0 0 0 3px ${alpha(primary.main, 0.25)}`,
        labelBg: primary.main,
        labelColor: primary.contrastText,
        labelBorder: primary.main,
      }
    : online
      ? {
          border: `2.5px solid ${success.main}`,
          shadow: `0 0 8px ${alpha(success.main, 0.5)}`,
          labelBg: tint(theme, 'success'),
          labelColor: success.dark,
          labelBorder: tintBorder(theme, 'success'),
        }
      : {
          border: `2.5px solid ${theme.palette.text.disabled}`,
          shadow: theme.shadows[1],
          labelBg: theme.palette.background.paper,
          labelColor: theme.palette.text.secondary,
          labelBorder: theme.palette.divider,
        };

  return (
    <Box
      onClick={() => onSelect(promoter)}
      sx={{
        textAlign: 'center',
        cursor: 'pointer',
        transition: 'transform 0.2s ease',
        '&:hover': { transform: 'scale(1.1)' },
        '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
      }}
    >
      {isHighlighted && (
        <Box
          sx={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -60%)',
            width: size + 16,
            height: size + 16,
            borderRadius: '50%',
            border: `2.5px solid ${primary.main}`,
            opacity: 0.5,
            animation: 'pulse-ring 1.4s ease-out infinite',
            '@keyframes pulse-ring': {
              '0%': { transform: 'translate(-50%, -60%) scale(0.85)', opacity: 0.7 },
              '100%': { transform: 'translate(-50%, -60%) scale(1.4)', opacity: 0 },
            },
            '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
          }}
        />
      )}
      {/* Caja del tamaño de la foto: el punto de estado se pega a ella y no al nombre. */}
      <Box sx={{ position: 'relative', zIndex: isHighlighted ? 10 : 1, width: size, mx: 'auto' }}>
        <Avatar
          src={cloudinaryThumb(promoter.profileImage, 32, 32)}
          alt={promoter.firstName}
          sx={{
            width: size,
            height: size,
            border: look.border,
            boxShadow: look.shadow,
            opacity: online ? 1 : 0.72,
            transition: 'all 0.2s ease',
          }}
        >
          {promoter.firstName?.charAt(0)}
        </Avatar>
        <Box
          sx={{
            position: 'absolute',
            bottom: 0,
            right: -2,
            width: 10,
            height: 10,
            borderRadius: '50%',
            bgcolor: online ? 'success.main' : 'text.disabled',
            border: '1.5px solid',
            borderColor: 'background.paper',
          }}
        />
      </Box>
      <Box
        sx={{
          display: 'inline-block',
          maxWidth: 72,
          mt: '2px',
          px: '5px',
          py: '1.5px',
          borderRadius: '6px',
          bgcolor: look.labelBg,
          color: look.labelColor,
          border: `1px solid ${look.labelBorder}`,
          fontSize: 10,
          fontWeight: 600,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
      >
        {promoter.firstName}
      </Box>
    </Box>
  );
});
