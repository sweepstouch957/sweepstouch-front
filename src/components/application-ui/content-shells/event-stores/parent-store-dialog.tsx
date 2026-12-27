'use client';

import DialogFrame from '@/components/application-ui/content-shells/campaign-requests/dialog-frame';
import { alertSx } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import { kitButton } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { Store } from '@/services/store.service';
import { sweepstakesClient, type EventStoreRow } from '@/services/sweepstakes.service';
import { Alert, Button, Stack } from '@mui/material';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import toast from 'react-hot-toast';
import StoreSearchField, { storeIdOf } from './store-search-field';

/** Elegir qué dueño ve el evento en su propio panel. Guardar vacío lo desliga. */
export default function ParentStoreDialog({
  row,
  onClose,
}: {
  row: EventStoreRow;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const current = row.parentStore;
  const [store, setStore] = useState<Store | null>(
    current ? ({ _id: current._id, name: current.name } as Store) : null
  );

  const save = useMutation({
    mutationFn: () =>
      sweepstakesClient.setEventStoreParent(row.store._id, store ? storeIdOf(store) : null),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['event-stores'] });
      toast.success(
        store ? `${store.name} ya ve este evento en su panel` : 'El evento quedó sin tienda dueña'
      );
      onClose();
    },
  });

  const removing = Boolean(current) && !store;

  return (
    <DialogFrame
      title="Tienda dueña del evento"
      hint={
        <>
          El dueño de la tienda que elijas verá <b>{row.sweepstake?.name || row.store.name}</b> en su
          panel, con los participantes entrando en el momento.
        </>
      }
      onClose={onClose}
      busy={save.isPending}
      actions={
        <>
          <Button
            onClick={onClose}
            disabled={save.isPending}
            sx={kitButton.outline}
          >
            Cancelar
          </Button>
          <Button
            onClick={() => save.mutate()}
            disabled={save.isPending || (!store && !current)}
            sx={kitButton.primary}
          >
            {save.isPending ? 'Guardando…' : removing ? 'Quitar tienda dueña' : 'Guardar'}
          </Button>
        </>
      }
    >
      <Stack
        gap={2.25}
        sx={{ p: 2.25 }}
      >
        <StoreSearchField
          value={store}
          onChange={setStore}
          status="active"
          label="Tienda dueña"
          helperText="Escribe el nombre para buscarla. Déjalo vacío si nadie debe ver el evento."
        />
        {removing && (
          <Alert
            severity="warning"
            sx={alertSx}
          >
            {current!.name} dejará de ver este evento en su panel.
          </Alert>
        )}
        {save.isError && (
          <Alert
            severity="error"
            sx={alertSx}
          >
            No se pudo guardar. Inténtalo de nuevo.
          </Alert>
        )}
      </Stack>
    </DialogFrame>
  );
}
