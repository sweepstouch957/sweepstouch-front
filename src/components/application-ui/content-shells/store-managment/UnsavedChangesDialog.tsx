'use client';

import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material';
import type { FC } from 'react';

interface Props {
  open: boolean;
  onStay: () => void;
  onLeave: () => void;
}

/** Pregunta antes de salir de una sección con un formulario a medio editar. */
export const UnsavedChangesDialog: FC<Props> = ({ open, onStay, onLeave }) => (
  <Dialog
    open={open}
    onClose={onStay}
    maxWidth="xs"
    fullWidth
  >
    <DialogTitle>Cambios sin guardar</DialogTitle>
    <DialogContent>
      <Typography
        variant="body2"
        color="text.secondary"
        lineHeight={1.7}
      >
        Tienes cambios sin guardar en esta sección. Si sales ahora se pierden.
      </Typography>
    </DialogContent>
    <DialogActions sx={{ px: 3, pb: 2.5 }}>
      <Button
        onClick={onLeave}
        color="error"
        size="small"
      >
        Salir sin guardar
      </Button>
      <Button
        onClick={onStay}
        variant="contained"
        size="small"
        autoFocus
      >
        Seguir editando
      </Button>
    </DialogActions>
  </Dialog>
);
