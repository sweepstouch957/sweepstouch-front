'use client';

/** Confirmación de "No quiere lista": apaga la lista del cliente y a los agentes de la tienda. */
import ChecklistRoundedIcon from '@mui/icons-material/ChecklistRounded';
import {
  Alert,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
} from '@mui/material';

const EFFECTS = [
  'La lista deja de verse en el linktree, en Mi cuenta y en el RCS.',
  'Los agentes no le cargan flyers, arte de campaña ni productos.',
  'La Revisión IA de todos los días salta esta tienda.',
];

export function NoListDialog({
  open,
  busy,
  onClose,
  onConfirm,
}: {
  open: boolean;
  busy: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Dialog
      open={open}
      onClose={() => !busy && onClose()}
      maxWidth="xs"
      fullWidth
      PaperProps={{ sx: { borderRadius: 3 } }}
    >
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1, pb: 0.5 }}>
        <ChecklistRoundedIcon color="warning" />
        ¿Dejar la tienda sin lista?
      </DialogTitle>
      <DialogContent>
        <Typography
          variant="body2"
          component="ul"
          sx={{ pl: 2.5, mt: 1, mb: 0, '& li': { mb: 0.5 } }}
        >
          {EFFECTS.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </Typography>
        <Alert
          severity="info"
          sx={{ mt: 2, borderRadius: 2 }}
        >
          No se borra ningún producto. Puedes volver a «Sí, quiere lista» cuando quieras.
        </Alert>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button
          onClick={onClose}
          disabled={busy}
        >
          Cancelar
        </Button>
        <Button
          variant="contained"
          color="warning"
          disableElevation
          disabled={busy}
          onClick={onConfirm}
          startIcon={
            busy ? (
              <CircularProgress
                size={14}
                color="inherit"
              />
            ) : undefined
          }
          sx={{ borderRadius: 999, fontWeight: 700 }}
        >
          {busy ? 'Guardando…' : 'Sí, sin lista'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
