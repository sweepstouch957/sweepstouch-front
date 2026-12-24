'use client';

import { kitButton } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle } from '@mui/material';
import type { ExtractedProduct } from './types';

/** La foto de un producto en grande. Se monta sólo mientras está abierta. */
export default function PhotoZoomDialog({
  product,
  onClose,
}: {
  product: ExtractedProduct;
  onClose: () => void;
}) {
  return (
    <Dialog
      open
      onClose={onClose}
      maxWidth="sm"
      fullWidth
    >
      <DialogTitle sx={{ fontSize: 16, fontWeight: 700 }}>
        {product.name || 'Foto del producto'}
      </DialogTitle>
      <DialogContent>
        <Box
          component="img"
          src={product.imageUrl}
          alt={product.name}
          sx={{ display: 'block', mx: 'auto', maxWidth: '100%', maxHeight: '60vh', objectFit: 'contain' }}
        />
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button
          onClick={onClose}
          sx={kitButton.outline}
        >
          Cerrar
        </Button>
      </DialogActions>
    </Dialog>
  );
}
