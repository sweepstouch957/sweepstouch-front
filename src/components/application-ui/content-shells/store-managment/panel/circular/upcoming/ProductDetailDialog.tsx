'use client';

/**
 * Ficha de un producto que espera su fecha: se abre al tocarlo en la rejilla. Acá se corrige
 * nombre, marca, tamaño y precios (se guardan al salir del campo), se busca otra foto, se
 * saca hoy o se decide que no salga.
 */
import type { StoreProduct } from '@/services/circular';
import { Button, Dialog, DialogActions, DialogContent, DialogTitle } from '@mui/material';
import { kitButton } from '../../../panel-kit';
import UpcomingProductCard from './UpcomingProductCard';
import type { UpcomingPatchFn } from './utils';

type Props = {
  product: StoreProduct | null;
  /** Abriendo el editor (se está pidiendo la imagen del flyer). */
  busy: boolean;
  rephotoing: boolean;
  onClose: () => void;
  onEdit: (p: StoreProduct) => void;
  onRephoto: (p: StoreProduct) => void;
  onPatch: UpcomingPatchFn;
  onPublish: (p: StoreProduct) => void;
  onCancel: (p: StoreProduct) => void;
};

export default function ProductDetailDialog({ product, onClose, ...card }: Props) {
  return (
    <Dialog
      open={!!product}
      onClose={onClose}
      maxWidth="xs"
      fullWidth
    >
      <DialogTitle sx={{ fontSize: 15, fontWeight: 700, pb: 1 }}>
        Corregir antes de que salga
      </DialogTitle>
      <DialogContent sx={{ pb: 1 }}>
        {product && (
          <UpcomingProductCard
            product={product}
            {...card}
          />
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button
          onClick={onClose}
          sx={kitButton.outline}
        >
          Listo
        </Button>
      </DialogActions>
    </Dialog>
  );
}
