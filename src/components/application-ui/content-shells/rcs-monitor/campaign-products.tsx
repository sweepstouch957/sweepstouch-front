'use client';

import {
  EmptyBlock,
  StatusPill,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { ProductDetail } from '@/services/analytics.service';
import { alpha, Box, Typography, type Theme } from '@mui/material';
import { categoryLabel, formatNumber } from './format';
import { rowMetaSx, rowTitleSx, ShareBar } from './monitor-ui';

/** Los productos que se compraron en una campaña, del más vendido al menos. */
export default function CampaignProducts({ products }: { products: ProductDetail[] }) {
  if (products.length === 0) {
    return (
      <EmptyBlock
        title="Sin productos todavía"
        hint="Aparecen cuando la cajera confirma compras de esta campaña."
      />
    );
  }

  const units = products.reduce((sum, p) => sum + p.quantity, 0);
  const max = Math.max(...products.map((p) => p.quantity));

  return (
    <Box
      sx={{
        px: 2.25,
        pt: 1,
        pb: 1.5,
        bgcolor: (t: Theme) => alpha(t.palette.text.primary, 0.02),
      }}
    >
      <Typography sx={{ ...rowMetaSx, fontWeight: 600, mb: 0.5 }}>
        {formatNumber(products.length)} productos comprados · {formatNumber(units)} unidades
      </Typography>
      {products.map((product, i) => (
        <Box
          key={`${product.product}-${i}`}
          sx={{ py: 0.9, display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}
        >
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography
              noWrap
              sx={rowTitleSx}
            >
              {product.product}
            </Typography>
            <Box
              sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 0.75, mt: 0.25 }}
            >
              <StatusPill
                label={product.matched ? 'En oferta' : 'Precio normal'}
                tone={product.matched ? 'success' : 'neutral'}
                dot={false}
              />
              <Typography sx={rowMetaSx}>
                {[
                  categoryLabel(product.category),
                  product.price,
                  `${formatNumber(product.uniqueCustomers)} clientes`,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </Typography>
            </Box>
            <Box sx={{ mt: 0.75 }}>
              <ShareBar
                value={units ? product.quantity : 0}
                max={max}
              />
            </Box>
          </Box>
          <Typography
            sx={{
              fontSize: 14,
              fontWeight: 700,
              fontVariantNumeric: 'tabular-nums',
              flexShrink: 0,
            }}
          >
            {formatNumber(product.quantity)}
          </Typography>
        </Box>
      ))}
    </Box>
  );
}
