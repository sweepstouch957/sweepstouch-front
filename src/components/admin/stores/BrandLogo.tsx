'use client';

import ImageOutlinedIcon from '@mui/icons-material/ImageOutlined';
import { alpha, Avatar } from '@mui/material';
import { NO_BRAND_IMAGE } from './use-save-brand';

type Props = {
  name?: string;
  /** Dirección de la imagen. Vacía o sin logotipo guardado ⇒ se muestra la inicial. */
  src?: string;
  size?: number;
};

/** Logotipo de una marca en un cuadro claro; si no tiene, la inicial de su nombre. */
export function BrandLogo({ name, src, size = 36 }: Props) {
  const initial = name?.trim().charAt(0).toUpperCase();
  return (
    <Avatar
      variant="rounded"
      alt=""
      src={src && src !== NO_BRAND_IMAGE ? src : undefined}
      sx={{
        width: size,
        height: size,
        flexShrink: 0,
        borderRadius: '10px',
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: (t) => alpha(t.palette.text.primary, 0.04),
        color: 'text.secondary',
        fontSize: Math.round(size * 0.4),
        fontWeight: 700,
        '& img': { objectFit: 'contain' },
      }}
    >
      {initial || <ImageOutlinedIcon fontSize="small" />}
    </Avatar>
  );
}
