'use client';

import DialogFrame from '@/components/application-ui/content-shells/campaign-requests/dialog-frame';
import { alertSx } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import { kitButton } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { useSweepstakes } from '@/hooks/fetching/sweepstakes/useSweepstakes';
import type { Store } from '@/services/store.service';
import { sweepstakesClient, type Sweepstakes } from '@/services/sweepstakes.service';
import { Alert, Autocomplete, Button, Stack, TextField } from '@mui/material';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import toast from 'react-hot-toast';
import StoreSearchField, { storeIdOf } from './store-search-field';

const sweepstakeId = (s: Sweepstakes): string => s.id || (s as any)._id;

/**
 * Convertir una tienda que ya existe en tienda de evento. Los primeros eventos se
 * armaron creando la tienda a mano y sin esto no aparecen en la lista.
 */
export default function LinkStoreDialog({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const [sweepstake, setSweepstake] = useState<Sweepstakes | null>(null);
  const [store, setStore] = useState<Store | null>(null);

  // Sólo los que están corriendo: sin el filtro se carga el histórico completo.
  const { data: sweepstakes = [], isLoading } = useSweepstakes({ status: 'in progress' });

  const save = useMutation({
    mutationFn: () =>
      sweepstakesClient.createEventStore(sweepstakeId(sweepstake!), { storeId: storeIdOf(store!) }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['event-stores'] });
      toast.success('La tienda ya está en la lista de eventos');
      onClose();
    },
  });

  return (
    <DialogFrame
      title="Agregar una tienda existente"
      hint="Para un evento cuya tienda ya se había creado antes."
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
            disabled={!sweepstake || !store || save.isPending}
            sx={kitButton.primary}
          >
            {save.isPending ? 'Agregando…' : 'Agregar a eventos'}
          </Button>
        </>
      }
    >
      <Stack
        gap={2.25}
        sx={{ p: 2.25 }}
      >
        <Autocomplete
          options={sweepstakes}
          loading={isLoading}
          loadingText="Cargando sorteos…"
          noOptionsText="Ningún sorteo en curso coincide"
          clearText="Quitar"
          openText="Abrir"
          closeText="Cerrar"
          value={sweepstake}
          onChange={(_, next) => setSweepstake(next)}
          getOptionLabel={(option) => option.name || ''}
          getOptionKey={sweepstakeId}
          isOptionEqualToValue={(option, selected) => sweepstakeId(option) === sweepstakeId(selected)}
          renderInput={(params) => (
            <TextField
              {...params}
              label="Sorteo del evento"
              helperText="Sólo aparecen los sorteos en curso."
            />
          )}
        />
        <StoreSearchField
          value={store}
          onChange={setStore}
          label="Tienda del evento"
          helperText="Escribe el nombre de la tienda para buscarla."
        />
        <Alert
          severity="warning"
          sx={alertSx}
        >
          La tienda saldrá de la lista de tiendas y ya no se podrá elegir para campañas. Úsalo sólo
          con tiendas creadas para un evento.
        </Alert>
        {save.isError && (
          <Alert
            severity="error"
            sx={alertSx}
          >
            No se pudo agregar la tienda. Inténtalo de nuevo.
          </Alert>
        )}
      </Stack>
    </DialogFrame>
  );
}
