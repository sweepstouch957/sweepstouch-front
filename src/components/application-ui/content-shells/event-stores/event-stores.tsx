'use client';

import {
  kitButton,
  PanelCard,
  SectionHeader,
  Segmented,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { useEventStores } from '@/hooks/fetching/sweepstakes/useEventStores';
import type { EventStoreRow } from '@/services/sweepstakes.service';
import { Box, Button, Stack, Typography } from '@mui/material';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { PERIODS, type Period } from './constants';
import DailyChart from './daily-chart';
import EventStats from './event-stats';
import EventsList from './events-list';
import LinkStoreDialog from './link-store-dialog';
import ParentStoreDialog from './parent-store-dialog';
import { useParticipantsDownload } from './use-participants-download';

const copyLink = async (link: string) => {
  try {
    await navigator.clipboard.writeText(link);
    toast.success('Enlace copiado. Ya puedes pegarlo.');
  } catch {
    toast.error('No se pudo copiar el enlace. Inténtalo de nuevo.');
  }
};

/**
 * Vista Eventos de la pantalla de sorteos: las tiendas creadas sólo para un evento.
 * El listado normal de tiendas las esconde porque sus números son de dueños de súper y
 * proveedores, no de clientes: ésta es la única pantalla donde se ven.
 */
export default function EventStores() {
  const [period, setPeriod] = useState<Period>('30');
  const [linkOpen, setLinkOpen] = useState(false);
  const [parentRow, setParentRow] = useState<EventStoreRow | null>(null);

  const { data, isLoading, isError, isFetching, refetch } = useEventStores(Number(period));
  const { downloadingId, download } = useParticipantsDownload();
  const reload = () => void refetch();

  return (
    <Stack gap={2}>
      <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
        Estas tiendas se crean sólo para un evento: a sus participantes no se les envían campañas.
      </Typography>

      <EventStats totals={data?.totals} />

      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.25 }}>
        <Typography sx={{ fontSize: 13, fontWeight: 600 }}>Días de la gráfica</Typography>
        <Segmented
          ariaLabel="Días de la gráfica"
          value={period}
          onChange={setPeriod}
          options={PERIODS}
        />
        <Box sx={{ ml: { md: 'auto' }, display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          <Button
            onClick={reload}
            disabled={isFetching}
            sx={kitButton.outline}
          >
            {isFetching ? 'Actualizando…' : 'Actualizar'}
          </Button>
          <Button
            onClick={() => setLinkOpen(true)}
            sx={kitButton.outline}
          >
            Agregar una tienda existente
          </Button>
        </Box>
      </Box>

      {!isError && (
        <DailyChart
          daily={data?.daily}
          loading={isLoading}
          period={`Últimos ${PERIODS.find((p) => p.value === period)!.label}`}
        />
      )}

      <PanelCard aria-label="Lista de eventos">
        <SectionHeader
          title="Eventos"
          count={data?.rows.length}
        />
        <EventsList
          rows={data?.rows ?? []}
          loading={isLoading}
          isError={isError}
          onRetry={reload}
          downloadingId={downloadingId}
          onCopy={copyLink}
          onDownload={download}
          onLinkParent={setParentRow}
        />
      </PanelCard>

      {/* Se montan sólo abiertos: al cerrar no queda nada elegido de antes. */}
      {linkOpen && <LinkStoreDialog onClose={() => setLinkOpen(false)} />}
      {parentRow && (
        <ParentStoreDialog
          row={parentRow}
          onClose={() => setParentRow(null)}
        />
      )}
    </Stack>
  );
}
