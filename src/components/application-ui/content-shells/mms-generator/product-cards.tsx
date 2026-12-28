'use client';

import { rowActionSx } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import { FilterPill } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { Box, Button, TextField } from '@mui/material';
import {
  CategorySelect,
  productKey,
  productLabel,
  ProductPhoto,
  type ProductRowsProps,
} from './product-controls';

const pairSx = { display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 1.25 } as const;

/**
 * Los productos cuando no hay ancho para la tabla: una tarjeta por producto, con cada
 * campo rotulado. Se acomodan solas en una o más columnas.
 */
export default function ProductCards({
  products,
  onPatch,
  onToggleHero,
  onRemove,
  onSearchPhoto,
  onZoomPhoto,
}: ProductRowsProps) {
  return (
    <Box
      component="ul"
      sx={{
        listStyle: 'none',
        m: 0,
        p: 2,
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(min(280px, 100%), 1fr))',
        gap: 1.5,
      }}
    >
      {products.map((product, index) => {
        const label = productLabel(product, index);
        return (
          <Box
            component="li"
            key={productKey(product, index)}
            sx={{
              p: 1.5,
              display: 'flex',
              flexDirection: 'column',
              gap: 1.25,
              minWidth: 0,
              border: '1px solid',
              borderColor: product.isHero ? 'primary.main' : 'divider',
              borderRadius: '14px',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
              <ProductPhoto
                product={product}
                label={label}
                onZoom={() => onZoomPhoto(product)}
                onSearch={() => onSearchPhoto(index)}
              />
              <TextField
                label="Producto"
                value={product.name}
                onChange={(e) => onPatch(index, { name: e.target.value })}
                size="small"
                fullWidth
              />
            </Box>
            <Box sx={pairSx}>
              <TextField
                label="Precio"
                value={product.price}
                onChange={(e) => onPatch(index, { price: e.target.value })}
                size="small"
                placeholder="$2.99"
              />
              <TextField
                label="Unidad"
                value={product.unit || ''}
                onChange={(e) => onPatch(index, { unit: e.target.value })}
                size="small"
                placeholder="lb"
              />
            </Box>
            <Box sx={pairSx}>
              <CategorySelect
                showLabel
                value={product.category}
                label={label}
                onChange={(category) => onPatch(index, { category })}
              />
              <TextField
                label="Ahorro"
                value={product.savings || ''}
                onChange={(e) => onPatch(index, { savings: e.target.value })}
                size="small"
                placeholder="40%"
              />
            </Box>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
              <FilterPill
                label={product.isHero ? 'Es el producto principal' : 'Poner como principal'}
                active={Boolean(product.isHero)}
                onClick={() => onToggleHero(index)}
              />
              <Button
                onClick={() => onRemove(index)}
                sx={{ ...rowActionSx, ml: 'auto', color: 'text.secondary' }}
              >
                Quitar
              </Button>
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}
