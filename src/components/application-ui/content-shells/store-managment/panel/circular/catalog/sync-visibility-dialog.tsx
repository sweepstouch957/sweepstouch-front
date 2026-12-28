'use client';

/**
 * Sincronizar lista: deja a la vista sólo lo del flyer o circular que manda hoy y oculta el
 * resto. Los agentes ya publican solos en cada fecha (17 nov 2026); esto es para cuando la
 * lista quedó con productos de más o de menos. Pide confirmar que se revisó, porque queda
 * registrado quién verificó.
 */
import type { CatalogSummary } from '@/services/circular';
import {
  Alert,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Stack,
} from '@mui/material';
import { Controller, useForm, useWatch, type Control } from 'react-hook-form';
import { fmtDate } from '../shared';
import type { SourceKind } from './constants';

type Values = { ok: boolean };

/** Los dos botones observan la casilla acá: marcarla no repinta el resto del diálogo. */
function SyncButtons({
  control,
  busy,
  onSync,
}: {
  control: Control<Values>;
  busy: boolean;
  onSync: (only: SourceKind) => void;
}) {
  const ok = useWatch({ control, name: 'ok' });
  return (
    <>
      <Button
        variant="outlined"
        disabled={!ok || busy}
        onClick={() => onSync('circular')}
      >
        Dejar sólo el circular
      </Button>
      <Button
        variant="contained"
        disabled={!ok || busy}
        onClick={() => onSync('flyer')}
      >
        {busy ? 'Sincronizando…' : 'Dejar sólo el flyer'}
      </Button>
    </>
  );
}

export function SyncVisibilityDialog({
  open,
  busy,
  pendingReview = 0,
  ruling,
  visibleNow,
  onClose,
  onSync,
}: {
  open: boolean;
  busy: boolean;
  /** Productos que quedaron marcados "Por revisar" (se dan por validados al sincronizar). */
  pendingReview?: number;
  /** La pieza que manda hoy (lo que queda a la vista). */
  ruling?: CatalogSummary['ruling'] | null;
  /** Productos que el cliente ve ahora mismo. */
  visibleNow?: number;
  onClose: () => void;
  onSync: (only: SourceKind) => void;
}) {
  const { control, reset } = useForm<Values>({ defaultValues: { ok: false } });
  const close = () => {
    reset();
    onClose();
  };
  const sync = (only: SourceKind) => {
    onSync(only);
    reset();
  };
  return (
    <Dialog
      open={open}
      onClose={close}
      maxWidth="sm"
      fullWidth
    >
      <DialogTitle sx={{ fontSize: 15, fontWeight: 700 }}>Sincronizar las listas de los clientes</DialogTitle>
      <DialogContent>
        {/* Qué va a quedar, con números. */}
        <Stack
          component="ul"
          gap={0.5}
          sx={{ pl: 2.5, mt: 0, mb: 1.5, fontSize: 14 }}
        >
          {ruling && (
            <li>
              Queda a la vista <strong>{ruling.title}</strong>: {ruling.uniqueProducts} productos,
              vigente hasta el {fmtDate(ruling.endDate)}.
            </li>
          )}
          {visibleNow != null && (
            <li>
              Hoy los clientes ven <strong>{visibleNow}</strong> producto
              {visibleNow === 1 ? '' : 's'}. Lo que no sea de la pieza que elijas se oculta.
            </li>
          )}
          {pendingReview > 0 && (
            <li>
              <strong>
                {pendingReview} producto{pendingReview === 1 ? '' : 's'}
              </strong>{' '}
              marcado{pendingReview === 1 ? '' : 's'} «Por revisar» queda
              {pendingReview === 1 ? '' : 'n'} validado{pendingReview === 1 ? '' : 's'}.
            </li>
          )}
        </Stack>
        <Alert
          severity="warning"
          sx={{ mb: 1.5 }}
        >
          Los agentes publican solos en cada fecha: los clientes ya ven estos precios. Si algo está
          mal, se reclama en la caja: revisa contra el flyer (botón flotante{' '}
          <strong>Ver flyer</strong>) antes de seguir.
        </Alert>
        <Controller
          name="ok"
          control={control}
          render={({ field }) => (
            <FormControlLabel
              control={
                <Checkbox
                  checked={field.value}
                  onChange={(e) => field.onChange(e.target.checked)}
                  inputRef={field.ref}
                />
              }
              label="Confirmo que esta información está bien: revisé nombres, precios, fotos y letra chica"
            />
          )}
        />
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          gap={1}
          sx={{ width: '100%', justifyContent: 'flex-end' }}
        >
          <Button onClick={close}>Cancelar</Button>
          <SyncButtons
            control={control}
            busy={busy}
            onSync={sync}
          />
        </Stack>
      </DialogActions>
    </Dialog>
  );
}
