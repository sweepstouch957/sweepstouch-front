'use client';

import { formatMoney } from '@/components/application-ui/content-shells/store-managment/panel/billing/utils/billingFormatters';
import { StatusPill } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { CampaignProduct } from '@/services/campaign-request.service';
import { alpha, Box, Typography, type Theme } from '@mui/material';
import type { ReactNode } from 'react';
import { productPrice } from './constants';

/** Rejilla de productos: dos por fila en el teléfono, más según el ancho. */
export const productGridSx = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(min(140px, 100%), 1fr))',
  gap: 1.5,
} as const;

/** La foto de un producto, o un hueco que dice que no tiene. */
export function ProductPhoto({ src, alt }: { src?: string; alt: string }) {
  const frameSx = {
    width: '100%',
    height: 96,
    borderRadius: '10px',
    bgcolor: (t: Theme) => alpha(t.palette.text.primary, 0.04),
  };
  if (!src)
    return (
      <Box sx={{ ...frameSx, display: 'grid', placeItems: 'center' }}>
        <Typography sx={{ fontSize: 12, color: 'text.disabled' }}>Sin foto</Typography>
      </Box>
    );
  return (
    <Box
      component="img"
      src={src}
      alt={alt}
      loading="lazy"
      sx={{ ...frameSx, display: 'block', objectFit: 'contain' }}
    />
  );
}

/** Un producto del pedido: foto, nombre, precio y oferta. */
export default function ProductTile({
  product,
  action,
}: {
  product: CampaignProduct;
  /** Un botón propio de donde se muestra (por ejemplo «Quitar»). */
  action?: ReactNode;
}) {
  return (
    <Box
      sx={{
        p: 1.25,
        display: 'flex',
        flexDirection: 'column',
        gap: 0.5,
        minWidth: 0,
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: '14px',
        bgcolor: 'background.paper',
      }}
    >
      <ProductPhoto
        src={product.imageUrl}
        alt={product.name}
      />
      <Typography sx={{ mt: 0.5, fontSize: 13, fontWeight: 700, overflowWrap: 'anywhere' }}>
        {product.name}
      </Typography>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: 0.75 }}>
        <Typography sx={{ fontSize: 14, fontWeight: 700, color: 'primary.main' }}>
          {productPrice(product) || 'Sin precio'}
        </Typography>
        {product.originalPrice ? (
          <Typography sx={{ fontSize: 12, color: 'text.disabled', textDecoration: 'line-through' }}>
            {formatMoney(product.originalPrice)}
          </Typography>
        ) : null}
      </Box>
      {product.discount && (
        <Box>
          <StatusPill
            label={product.discount}
            tone="error"
            dot={false}
          />
        </Box>
      )}
      {product.description && (
        <Typography sx={{ fontSize: 12, color: 'text.secondary', overflowWrap: 'anywhere' }}>
          {product.description}
        </Typography>
      )}
      {action && <Box sx={{ mt: 'auto', pt: 0.5 }}>{action}</Box>}
    </Box>
  );
}
