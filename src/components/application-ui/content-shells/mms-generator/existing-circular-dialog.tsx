'use client';

import {
  kitButton,
  StatusPill,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
} from '@mui/material';
import type { ExistingCircular } from './types';

type Props = {
  open: boolean;
  circular: ExistingCircular | null;
  onUseExisting: () => void;
  onUploadNew: () => void;
  onClose: () => void;
};

/** La tienda ya tiene un circular vigente: se elige entre usarlo o subir un flyer nuevo. */
export default function ExistingCircularDialog({
  open,
  circular,
  onUseExisting,
  onUploadNew,
  onClose,
}: Props) {
  const isActive = circular?.status === 'active';
  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="xs"
      fullWidth
    >
      <DialogTitle sx={{ fontSize: 16, fontWeight: 700 }}>Esta tienda ya tiene un circular</DialogTitle>
      <DialogContent>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
          <Typography sx={{ fontSize: 14, fontWeight: 700, overflowWrap: 'anywhere' }}>
            {circular?.title || circular?.storeSlug}
          </Typography>
          <StatusPill
            label={isActive ? 'Activo' : 'Programado'}
            tone={isActive ? 'success' : 'warning'}
          />
        </Box>
        <Typography sx={{ mt: 1.5, fontSize: 13.5, color: 'text.secondary', lineHeight: 1.5 }}>
          Puedes seguir con ese circular, que ya trae sus productos y sus recetas, o subir un flyer
          nuevo que lo reemplace.
        </Typography>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5, flexWrap: 'wrap', rowGap: 1 }}>
        <Button
          onClick={onClose}
          sx={{ ...kitButton.outline, border: 0, color: 'text.secondary', mr: 'auto' }}
        >
          Cerrar
        </Button>
        <Button
          onClick={onUploadNew}
          sx={kitButton.outline}
        >
          Subir un flyer nuevo
        </Button>
        <Button
          onClick={onUseExisting}
          sx={kitButton.primary}
        >
          Usar ese circular
        </Button>
      </DialogActions>
    </Dialog>
  );
}
