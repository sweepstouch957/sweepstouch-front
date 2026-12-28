'use client';

/** Lo que comparten la tabla (pantalla ancha) y las tarjetas (teléfono) de la lista. */

import { rowActionSx } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import { StatusPill } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { routes } from '@/router/routes';
import type { CampaignProduct, CampaignRequest } from '@/services/campaign-request.service';
import { Box, Button, Typography } from '@mui/material';
import NextLink from 'next/link';
import type { MouseEvent, SyntheticEvent } from 'react';
import { productPrice, proposalMeta, storeLabel } from './constants';

export type RequestRowsProps = {
  requests: CampaignRequest[];
  onOpen: (request: CampaignRequest) => void;
};

export const softLineSx = { fontSize: 12.5, color: 'text.secondary', overflowWrap: 'anywhere' } as const;

/** Corta un texto largo a dos renglones. */
export const twoLinesSx = {
  display: '-webkit-box',
  WebkitLineClamp: 2,
  WebkitBoxOrient: 'vertical',
  overflow: 'hidden',
} as const;

const SHOWN_PRODUCTS = 3;

/** Los primeros productos del pedido con su precio, y cuántos más hay. */
export function ProductsPreview({ products = [] }: { products?: CampaignProduct[] }) {
  if (products.length === 0) return <Typography sx={softLineSx}>Sin productos</Typography>;
  const hidden = products.length - SHOWN_PRODUCTS;

  return (
    <Box
      component="ul"
      sx={{ listStyle: 'none', m: 0, p: 0 }}
    >
      {products.slice(0, SHOWN_PRODUCTS).map((product, index) => (
        <Box
          component="li"
          key={`${product.name}-${index}`}
          sx={{ display: 'flex', alignItems: 'baseline', gap: 0.75, fontSize: 12.5 }}
        >
          <Typography
            sx={{ minWidth: 0, fontSize: 'inherit', fontWeight: 600 }}
            title={product.name}
            noWrap
          >
            {product.name}
          </Typography>
          <Typography sx={{ fontSize: 'inherit', color: 'text.secondary', whiteSpace: 'nowrap' }}>
            {productPrice(product)}
          </Typography>
        </Box>
      ))}
      {hidden > 0 && <Typography sx={softLineSx}>y {hidden} más</Typography>}
    </Box>
  );
}

/** Cómo va el diseño: la miniatura del último enviado, su respuesta y quién diseña. */
export function DesignPreview({ request }: { request: CampaignRequest }) {
  const sent = request.proposals?.length ?? 0;
  const last = request.proposals?.[sent - 1];
  const lastChange = request.changeRequests?.[request.changeRequests.length - 1];

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, minWidth: 0 }}>
      {last ? (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          {last.imageUrl && (
            <Box
              component="img"
              src={last.imageUrl}
              alt=""
              loading="lazy"
              onError={(e: SyntheticEvent<HTMLImageElement>) => {
                e.currentTarget.style.display = 'none';
              }}
              sx={{
                width: 40,
                height: 40,
                flexShrink: 0,
                objectFit: 'cover',
                borderRadius: '8px',
                border: '1px solid',
                borderColor: 'divider',
              }}
            />
          )}
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontSize: 12.5, fontWeight: 600 }}>
              Diseño {sent}
              {last.isAIGenerated ? ' · hecho con IA' : ''}
            </Typography>
            <StatusPill
              label={proposalMeta(last.status).label}
              tone={proposalMeta(last.status).tone}
            />
          </Box>
        </Box>
      ) : (
        <Typography sx={softLineSx}>Sin diseño todavía</Typography>
      )}

      {lastChange && (
        <Typography
          sx={{ ...softLineSx, ...twoLinesSx }}
          title={lastChange.description}
        >
          Cambio pedido: {lastChange.description}
        </Typography>
      )}

      <Typography sx={softLineSx}>
        {request.assignedDesignerName
          ? `Lo diseña ${request.assignedDesignerName}`
          : 'Sin diseñador asignado'}
      </Typography>
    </Box>
  );
}

/** Enlace a la solicitud. Dice a dónde lleva, no es un icono que hay que adivinar. */
export function OpenRequestLink({ request }: { request: CampaignRequest }) {
  return (
    <Button
      component={NextLink}
      href={routes.admin.management['campaign-requests'].detail(request._id)}
      aria-label={`Abrir la solicitud de ${storeLabel(request)}`}
      // La fila entera también abre la solicitud: sin esto se navegaría dos veces.
      onClick={(e: MouseEvent) => e.stopPropagation()}
      sx={{ ...rowActionSx, color: 'primary.main' }}
    >
      Abrir
    </Button>
  );
}
