'use client';

/**
 * Agrega a la tienda activa los números de la inactiva que todavía no tiene, sin mandar
 * campaña. Se elige si pasan a recibir las campañas de la tienda o sólo cuentan en su
 * audiencia. Queda registrado y se puede deshacer desde la misma pantalla.
 */
import { kitButton } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { alertSx } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import type { RecaptureNeighbor, RecaptureRow } from '@/services/recapture.service';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Stack,
  Switch,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { num, numbersOf } from './recapture-model';
import { dialogPaperSx, dialogTitleSx } from './recapture-ui';
import { useAddToStore } from './use-recapture';

type Props = {
  source: RecaptureRow['store'];
  target: RecaptureNeighbor;
  onClose: () => void;
  onDone: () => void;
};

/** Este diálogo es la confirmación: dice qué pasa, a cuántos, y recién ahí se hace. */
export function RecaptureAddDialog({ source, target, onClose, onDone }: Props) {
  const [direct, setDirect] = useState(true);
  const add = useAddToStore({ sourceId: source.id, targetId: target.id }, target.name, onDone);
  const nobodyLeft = target.recoverable === 0;

  return (
    <Dialog
      open
      onClose={add.isPending ? undefined : onClose}
      fullWidth
      maxWidth="xs"
      aria-labelledby="recapture-add-title"
      PaperProps={{ sx: dialogPaperSx }}
    >
      <DialogTitle
        id="recapture-add-title"
        sx={dialogTitleSx}
      >
        ¿Pasar los números a {target.name} sin mandar mensaje?
      </DialogTitle>
      <DialogContent>
        <Stack gap={1.5}>
          <Typography sx={{ fontSize: 13.5, color: 'text.secondary' }}>
            Los <b>{num(target.recoverable)}</b> números de <b>{source.name}</b> (inactiva) que
            todavía no son clientes de <b>{target.name}</b> pasan a serlo. Ahora no se les manda
            nada y después se puede deshacer desde esta misma pantalla.
          </Typography>
          <FormControlLabel
            sx={{ m: 0, gap: 1 }}
            control={
              <Switch
                checked={direct}
                onChange={(e) => setDirect(e.target.checked)}
              />
            }
            label={
              <Typography sx={{ fontSize: 13.5, fontWeight: 600 }}>
                Que reciban las campañas de la tienda
              </Typography>
            }
          />
          <Alert
            severity={direct ? 'warning' : 'info'}
            sx={alertSx}
          >
            {direct
              ? `Desde la próxima campaña de ${target.name} les llegan sus mensajes y suben su costo. Ojo: ellos se suscribieron a otra tienda.`
              : 'Sólo cuentan en la audiencia y en el costo de la tienda; no reciben mensajes (igual que el relleno de audiencia).'}
          </Alert>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5, flexWrap: 'wrap', rowGap: 1 }}>
        <Button
          onClick={onClose}
          disabled={add.isPending}
          sx={kitButton.outline}
        >
          No, cancelar
        </Button>
        <Button
          onClick={() => add.mutate(direct)}
          disabled={add.isPending || nobodyLeft}
          sx={kitButton.primary}
        >
          {add.isPending ? 'Pasando…' : `Sí, pasar ${numbersOf(target.recoverable)}`}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
