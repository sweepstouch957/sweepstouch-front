'use client';

import {
  EmptyBlock,
  PageHeader,
  PanelCard,
  panelDivider,
  Segmented,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { noteSx } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import { useConfirm } from '@/components/base/confirm';
import type { RecaptureNeighbor } from '@/services/recapture.service';
import { Alert, Box, Button, Skeleton, Stack, Typography, type Theme } from '@mui/material';
import dynamic from 'next/dynamic';
import { useState } from 'react';
import { RecaptureAddDialog } from './add-dialog';
import CampaignHistory from './campaign-history';
import NearbyStores from './nearby-stores';
import {
  DEFAULT_RADIUS_MI,
  numbersOf,
  pickNeighbor,
  pickStore,
  type RecaptureTab,
} from './recapture-model';
import RecaptureStats from './recapture-stats';
import { RecaptureSendDialog } from './send-dialog';
import StorePicker from './store-picker';
import { useRecapture, useRefreshRecapture, useUndoAdd } from './use-recapture';

const RecaptureMap = dynamic(() => import('./recapture-map'), {
  ssr: false,
  loading: () => (
    <Skeleton
      variant="rounded"
      height={440}
    />
  ),
});

type PendingAction = { neighbor: RecaptureNeighbor; mode: 'send' | 'add' };

/**
 * Recaptura de números. Las tiendas inactivas tienen números que ya nadie usa: acá se ve
 * qué tienda activa le queda cerca a cada una (por código postal o distancia) y se les
 * agenda una campaña invitándolos a suscribirse a esa tienda. Es el único archivo de la
 * carpeta que arma la pantalla; el resto recibe datos y avisa por props.
 */
export default function Recapture() {
  const confirm = useConfirm();
  const [radiusMi, setRadiusMi] = useState(DEFAULT_RADIUS_MI);
  const [storeId, setStoreId] = useState<string | null>(null);
  const [neighborId, setNeighborId] = useState<string | null>(null);
  const [tab, setTab] = useState<RecaptureTab>('nearby');
  const [action, setAction] = useState<PendingAction | null>(null);

  const recapture = useRecapture(radiusMi);
  const refreshList = useRefreshRecapture();
  const refresh = () => {
    setAction(null);
    refreshList();
  };
  const undo = useUndoAdd(refresh);

  const rows = recapture.data?.rows ?? [];
  const totals = recapture.data?.totals;
  const selected = pickStore(rows, storeId);
  const target = selected ? pickNeighbor(selected.nearby, neighborId) : null;

  const askUndo = (neighbor: RecaptureNeighbor) => {
    if (!selected) return;
    void confirm({
      title: '¿Quitar los números que se le pasaron?',
      description: `Dejan de ser clientes de ${neighbor.name}. Siguen siendo de ${selected.store.name} y se les puede volver a invitar.`,
      details: [
        ['Tienda activa', neighbor.name],
        ['Venían de', selected.store.name],
        ['Se quitan', numbersOf(neighbor.added)],
      ],
      confirmLabel: 'Sí, quitarlos',
      cancelLabel: 'No, dejarlos',
      severity: 'error',
    }).then((ok) => ok && undo.mutate({ sourceId: selected.store.id, targetId: neighbor.id }));
  };

  return (
    <Stack gap={2}>
      <PageHeader
        eyebrow="Campañas"
        title="Recaptura de números"
        description="Los números de una tienda inactiva ya no reciben nada. Aquí los invitas a suscribirse a la tienda activa que les queda más cerca."
      />

      {recapture.isLoading && (
        <Stack
          gap={2}
          aria-busy
          aria-label="Cargando la recaptura"
        >
          <Skeleton
            variant="rounded"
            height={84}
          />
          <Skeleton
            variant="rounded"
            height={420}
          />
        </Stack>
      )}

      {!recapture.isLoading && (recapture.isError || !totals) && (
        <Alert
          severity="error"
          sx={{ fontSize: 13 }}
          action={
            <Button
              color="inherit"
              size="small"
              onClick={() => void recapture.refetch()}
            >
              Reintentar
            </Button>
          }
        >
          No se pudo cargar la recaptura. Inténtalo de nuevo.
        </Alert>
      )}

      {!recapture.isLoading && !recapture.isError && totals && !selected && (
        <PanelCard>
          <EmptyBlock
            title="No hay números que recapturar"
            hint="Ninguna tienda inactiva tiene números activos en este momento."
          />
        </PanelCard>
      )}

      {!recapture.isLoading && !recapture.isError && totals && selected && (
        <Stack
          gap={2}
          sx={{ opacity: recapture.isFetching ? 0.6 : 1, transition: 'opacity .2s' }}
        >
          <RecaptureStats
            totals={totals}
            radiusMi={radiusMi}
          />

          <PanelCard aria-label="Invitar a los números de una tienda inactiva">
            <StorePicker
              rows={rows}
              selected={selected}
              radiusMi={radiusMi}
              onSelect={setStoreId}
              onRadiusChange={setRadiusMi}
            />

            <Box
              sx={{
                px: 2.25,
                py: 1.25,
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: 1.25,
                borderBlock: (t: Theme) => `1px solid ${panelDivider(t)}`,
              }}
            >
              <Segmented
                ariaLabel={`Qué ver de ${selected.store.name}`}
                value={tab}
                onChange={setTab}
                options={[
                  { value: 'nearby', label: `Tiendas cercanas (${selected.nearby.length})` },
                  { value: 'map', label: 'Mapa' },
                  {
                    value: 'campaigns',
                    label: `Invitaciones hechas (${selected.campaigns.length})`,
                  },
                ]}
              />
              <Typography sx={{ ...noteSx, overflowWrap: 'anywhere' }}>
                {selected.store.name}: {numbersOf(selected.store.audience)} que hoy no reciben nada.
              </Typography>
            </Box>

            {tab === 'nearby' && (
              <NearbyStores
                source={selected.store}
                nearby={selected.nearby}
                target={target}
                radiusMi={radiusMi}
                undoing={undo.isPending}
                onPick={setNeighborId}
                onInvite={(neighbor) => setAction({ neighbor, mode: 'send' })}
                onAddDirect={(neighbor) => setAction({ neighbor, mode: 'add' })}
                onUndo={askUndo}
              />
            )}

            {tab === 'map' && (
              <Box sx={{ p: 2.25, display: 'flex', flexDirection: 'column', gap: 1.25 }}>
                <RecaptureMap
                  rows={rows}
                  selected={selected}
                  onSelect={setStoreId}
                  onPickNeighbor={(neighbor) => {
                    setNeighborId(neighbor.id);
                    setAction({ neighbor, mode: 'send' });
                  }}
                />
                <Typography sx={noteSx}>
                  En rojo están las tiendas inactivas, con la cantidad de números que tienen; en
                  verde, las tiendas activas cerca de la elegida. Toca una roja para elegirla o una
                  verde para prepararle la invitación.
                  {!selected.store.coords &&
                    ` ${selected.store.name} no tiene ubicación cargada, por eso no sale en el mapa.`}
                </Typography>
              </Box>
            )}

            {tab === 'campaigns' && (
              <CampaignHistory
                campaigns={selected.campaigns}
                nearby={selected.nearby}
              />
            )}
          </PanelCard>
        </Stack>
      )}

      {/* Se montan sólo abiertos: cada vez arrancan limpios para esa pareja de tiendas. */}
      {action && selected && action.mode === 'send' && (
        <RecaptureSendDialog
          key={`${selected.store.id}-${action.neighbor.id}`}
          source={selected.store}
          target={action.neighbor}
          onClose={() => setAction(null)}
          onSent={refresh}
        />
      )}
      {action && selected && action.mode === 'add' && (
        <RecaptureAddDialog
          source={selected.store}
          target={action.neighbor}
          onClose={() => setAction(null)}
          onDone={refresh}
        />
      )}
    </Stack>
  );
}
