'use client';

import { rowActionSx } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import { StatusPill } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { Promo } from '@/services/promo.service';
import { isVideoUrl } from '@/services/upload.service';
import { Box, Button, Link, Stack } from '@mui/material';
import { adStatus, adStoreLabel, placeLabel } from './constants';

/** Lo que reciben la tabla y las tarjetas: los mismos anuncios, dibujados distinto. */
export type AdRowsProps = {
  promos: Promo[];
  onEdit: (promo: Promo) => void;
  onDelete: (promo: Promo) => void;
  onPreview: (url: string, title: string) => void;
};

export const adTitle = (promo: Pick<Promo, 'title'>) => promo.title || 'Sin título';

/** Miniatura del anuncio (imagen o video). Al tocarla se abre en grande. */
export function AdThumb({ promo, onPreview }: { promo: Promo; onPreview: AdRowsProps['onPreview'] }) {
  const isVideo = isVideoUrl(promo.imageMobile);

  return (
    <Box
      component="button"
      type="button"
      onClick={() => onPreview(promo.imageMobile, promo.title)}
      aria-label={`Ver «${adTitle(promo)}» en grande`}
      title="Ver en grande"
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
  );
}

/** La tienda del anuncio; si tiene una, lleva a su ficha en otra pestaña. */
export function AdStore({ promo }: { promo: Promo }) {
  const label = adStoreLabel(promo);
  if (!promo.storeId?._id) return <>{label}</>;

  return (
    <Link
      href={`/admin/management/stores/edit/${promo.storeId._id}`}
      target="_blank"
      rel="noopener noreferrer"
      color="inherit"
      underline="hover"
      title="Abrir la tienda en otra pestaña"
    >
      {label}
    </Link>
  );
}

/** Activo, programado o terminado. */
export function AdStatusPill({ promo }: { promo: Promo }) {
  const status = adStatus(promo.status);
  return (
    <StatusPill
      label={status.label}
      tone={status.tone}
    />
  );
}

/** Dónde se muestra y en qué estado está, juntos: así van en la tarjeta del teléfono. */
export function AdPills({ promo }: { promo: Promo }) {
  return (
    <Stack
      direction="row"
      flexWrap="wrap"
      gap={0.75}
    >
      <StatusPill
        label={placeLabel(promo.type)}
        dot={false}
      />
      <AdStatusPill promo={promo} />
    </Stack>
  );
}

/** Acciones de un anuncio, con texto que dice lo que hacen. */
export function AdActions({
  promo,
  onEdit,
  onDelete,
}: {
  promo: Promo;
  onEdit: AdRowsProps['onEdit'];
  onDelete: AdRowsProps['onDelete'];
}) {
  const title = adTitle(promo);
  return (
    <Stack
      direction="row"
      gap={0.25}
    >
      <Button
        onClick={() => onEdit(promo)}
        aria-label={`Editar ${title}`}
        sx={rowActionSx}
      >
        Editar
      </Button>
      <Button
        color="inherit"
        onClick={() => onDelete(promo)}
        aria-label={`Eliminar ${title}`}
        sx={{ ...rowActionSx, color: 'text.secondary', '&:hover': { color: 'error.main' } }}
      >
        Eliminar
      </Button>
    </Stack>
  );
}
