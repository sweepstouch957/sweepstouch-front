'use client';

import {
  Box,
  Button,
  Checkbox,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  TextField,
  Typography,
} from '@mui/material';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useBulkDeactivate, useBulkDeactivatePreview } from './use-customers-directory';

type Props = { storeId: string; onClose: () => void };

type FormValues = { keepSweepstouch: boolean; before: string };

// Origen del registro (SweepstakeParticipant.method / cupón de bienvenida).
// Un cliente puede tener varios, por eso el desglose puede sumar más que el total.
const METHOD_LABELS: Record<string, string> = {
  cashier: 'Cajeras',
  promotor: 'Promotoras',
  referral: 'Referidos',
  tablet: 'Tablet / kiosko',
  qr: 'QR',
  web: 'Web / linktree',
  pinpad: 'Pinpad',
  welcome: 'Bienvenida',
};

const count = (n?: number) => (n ?? 0).toLocaleString('es-US');

/**
 * Inactivar en bloque (fecha de alta y/o sólo base importada): la vista previa se recalcula
 * con cada cambio y el botón dice cuántos se van a inactivar. Se monta sólo mientras está
 * abierto, así el formulario y la vista previa empiezan de cero cada vez.
 */
export default function BulkDeactivateDialog({ storeId, onClose }: Props) {
  const { control, register, handleSubmit } = useForm<FormValues>({
    defaultValues: { keepSweepstouch: true, before: '' },
  });
  const { keepSweepstouch, before } = useWatch({ control });
  const options = { before: before || undefined, keepSweepstouch: Boolean(keepSweepstouch) };
  // El backend exige al menos un filtro: sin fecha y sin "conservar" no hay nada que calcular.
  const ready = Boolean(options.before) || options.keepSweepstouch;

  const preview = useBulkDeactivatePreview(storeId, options, ready);
  const apply = useBulkDeactivate(storeId);
  const matched = preview.data?.matched ?? 0;
  const { ref: beforeRef, ...beforeField } = register('before');

  return (
    <Dialog
      open
      onClose={apply.isPending ? undefined : onClose}
      maxWidth="xs"
      fullWidth
      PaperProps={{
        component: 'form',
        onSubmit: handleSubmit(() => apply.mutate(options, { onSuccess: onClose })),
      }}
    >
      <DialogTitle sx={{ fontWeight: 700 }}>Inactivar clientes en bloque</DialogTitle>
      <DialogContent>
        <FormControlLabel
          control={
            <Controller
              name="keepSweepstouch"
              control={control}
              render={({ field }) => (
                <Checkbox
                  checked={field.value}
                  onChange={(e) => field.onChange(e.target.checked)}
                />
              )}
            />
          }
          label={
            <Box>
              <Typography fontWeight={600}>Conservar los metidos por Sweepstouch</Typography>
              <Typography
                variant="body2"
                color="text.secondary"
              >
                Cajeras, promotoras, referidos, tablet, QR, web y bienvenida. Sólo se inactiva la
                base importada.
              </Typography>
            </Box>
          }
          sx={{ alignItems: 'flex-start', mb: 2, '& .MuiCheckbox-root': { pt: 0.25 } }}
        />
        <TextField
          type="date"
          label="Creados antes de (opcional)"
          inputRef={beforeRef}
          {...beforeField}
          InputLabelProps={{ shrink: true }}
          fullWidth
        />
        <Typography
          variant="body2"
          color="text.secondary"
          mt={1.5}
        >
          Inactivar apaga el número en todas las tiendas donde está registrado, no sólo en esta.
        </Typography>

        {ready && (
          <Box mt={2}>
            {preview.isFetching ? (
              <CircularProgress size={20} />
            ) : preview.isError ? (
              <Typography color="error">No se pudo calcular el resumen.</Typography>
            ) : (
              <>
                {preview.data?.sweepstouch && (
                  <Box mb={1.5}>
                    <Typography>
                      Metidos por Sweepstouch (se conservan):{' '}
                      <b>{count(preview.data.sweepstouch.total)}</b>
                    </Typography>
                    {Object.entries(preview.data.sweepstouch.byMethod)
                      .filter(([, n]) => n > 0)
                      .sort((a, b) => b[1] - a[1])
                      .map(([m, n]) => (
                        <Typography
                          key={m}
                          variant="body2"
                          color="text.secondary"
                          pl={2}
                        >
                          {METHOD_LABELS[m] ?? m}: {count(n)}
                        </Typography>
                      ))}
                  </Box>
                )}
                <Typography>
                  Se inactivarán: <b>{count(matched)}</b>
                </Typography>
                <Typography>
                  Quedan activos: <b>{count(preview.data?.remaining)}</b>
                </Typography>
              </>
            )}
          </Box>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button
          onClick={onClose}
          disabled={apply.isPending}
        >
          Cancelar
        </Button>
        <Button
          type="submit"
          variant="contained"
          color="warning"
          disabled={!ready || !matched || preview.isFetching || preview.isError || apply.isPending}
        >
          {apply.isPending ? 'Inactivando…' : `Inactivar ${count(matched)}`}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
