'use client';

import { tableSx } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import {
  alpha,
  Box,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
} from '@mui/material';
import {
  CategorySelect,
  HeroToggle,
  productKey,
  productLabel,
  ProductPhoto,
  RemoveProductButton,
  type ProductRowsProps,
} from './product-controls';

/** Los productos en escritorio: una fila por producto, todo editable en el lugar. */
export default function ProductsTable({
  products,
  onPatch,
  onToggleHero,
  onRemove,
  onSearchPhoto,
  onZoomPhoto,
}: ProductRowsProps) {
  return (
    <Box sx={{ overflowX: 'auto' }}>
      <Table
        size="small"
        sx={{ ...tableSx, minWidth: 680, '& th, & td': { ...tableSx['& th, & td'], px: 1.25 } }}
      >
        <TableHead>
          <TableRow>
            <TableCell sx={{ width: 76 }}>Principal</TableCell>
            <TableCell sx={{ width: 88 }}>Foto</TableCell>
            <TableCell>Producto</TableCell>
            <TableCell sx={{ width: 96 }}>Precio</TableCell>
            <TableCell sx={{ width: 84 }}>Unidad</TableCell>
            <TableCell sx={{ width: 168 }}>Categoría</TableCell>
            <TableCell sx={{ width: 84 }}>Ahorro</TableCell>
            <TableCell
              aria-label="Quitar"
              sx={{ width: 48 }}
            />
          </TableRow>
        </TableHead>
        <TableBody>
          {products.map((product, index) => {
            const label = productLabel(product, index);
            return (
              <TableRow
                key={productKey(product, index)}
                sx={{
                  bgcolor: (t) => (product.isHero ? alpha(t.palette.primary.main, 0.04) : 'transparent'),
                }}
              >
                <TableCell>
                  <HeroToggle
                    isHero={Boolean(product.isHero)}
                    label={label}
                    onClick={() => onToggleHero(index)}
                  />
                </TableCell>
                <TableCell>
                  <ProductPhoto
                    product={product}
                    label={label}
                    onZoom={() => onZoomPhoto(product)}
                    onSearch={() => onSearchPhoto(index)}
                  />
                </TableCell>
                <TableCell>
                  <TextField
                    value={product.name}
                    onChange={(e) => onPatch(index, { name: e.target.value })}
                    size="small"
                    variant="standard"
                    fullWidth
                    placeholder="Nombre del producto"
                    inputProps={{ 'aria-label': `Nombre del producto ${index + 1}` }}
                  />
                </TableCell>
                <TableCell>
                  <TextField
                    value={product.price}
                    onChange={(e) => onPatch(index, { price: e.target.value })}
                    size="small"
                    variant="standard"
                    placeholder="$2.99"
                    inputProps={{ 'aria-label': `Precio: ${label}`, style: { fontWeight: 700 } }}
                  />
                </TableCell>
                <TableCell>
                  <TextField
                    value={product.unit || ''}
                    onChange={(e) => onPatch(index, { unit: e.target.value })}
                    size="small"
                    variant="standard"
                    placeholder="lb"
                    inputProps={{ 'aria-label': `Unidad: ${label}` }}
                  />
                </TableCell>
                <TableCell>
                  <CategorySelect
                    value={product.category}
                    label={label}
                    onChange={(category) => onPatch(index, { category })}
                  />
                </TableCell>
                <TableCell>
                  <TextField
                    value={product.savings || ''}
                    onChange={(e) => onPatch(index, { savings: e.target.value })}
                    size="small"
                    variant="standard"
                    placeholder="40%"
                    inputProps={{ 'aria-label': `Ahorro: ${label}` }}
                  />
                </TableCell>
                <TableCell>
                  <RemoveProductButton
                    label={label}
                    onClick={() => onRemove(index)}
                  />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </Box>
  );
}
