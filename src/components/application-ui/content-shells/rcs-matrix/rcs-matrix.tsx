'use client';

import {
  kitButton,
  PageHeader,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { useCustomization } from '@/hooks/use-customization';
import DownloadRounded from '@mui/icons-material/DownloadRounded';
import RefreshRounded from '@mui/icons-material/RefreshRounded';
import WhatsApp from '@mui/icons-material/WhatsApp';
import { Box, Button, Container, Drawer, LinearProgress, Skeleton, Stack } from '@mui/material';
import React, { useCallback, useMemo, useState } from 'react';
import { headerOffsetPlus } from 'src/theme/utils';
import { useAttended, useNotes } from './attended';
import { PRESETS } from './constants';
import { downloadMatrixCsv } from './matrix-csv';
import { MatrixFilters } from './matrix-filters';
import type { PersonRow } from './matrix-model';
import { MatrixSummary } from './matrix-summary';
import { PersonDetail } from './person-detail';
import { PersonQueue } from './person-queue';
import { SendWaDialog } from './send-wa-dialog';
import { StoreRail } from './store-rail';
import { Notice } from './ui';
import { useMatrixData, type MatrixFilters as Filters } from './use-matrix-data';
import { useSelection } from './use-selection';
import { buildSendBatch, type SendBatch } from './whatsapp-bot';

const initialFilters = (): Filters => ({
  range: PRESETS[0].range(),
  store: 'all',
  q: '',
  waFilter: 'all',
});

/**
 * Matriz RCS: la lista de llamadas del día.
 *
 * Arriba los números del período y los filtros; abajo las tiendas (dónde hay
 * trabajo) y las personas (a quién se atiende ahora). La ficha de cada persona
 * se abre al costado, así la lista nunca se pierde de vista.
 *
 * Acá sólo hay estado y composición: lo que se lee está en use-matrix-data.ts
 * y lo derivado puro en matrix-model.ts.
 */
export default function RcsMatrix(): React.JSX.Element {
  const customization = useCustomization();
  const [filters, setFilters] = useState<Filters>(initialFilters);
  const [batch, setBatch] = useState<SendBatch | null>(null);
  const [selectedKey, setSelectedKey] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { mark, isAttended, count: attendedCount } = useAttended();
  const { notes, setNote } = useNotes();
  const { checked, toggle, toggleMany, remove, clear } = useSelection();

  const attended = useMemo(() => ({ isAttended, count: attendedCount }), [isAttended, attendedCount]);
  const data = useMatrixData(filters, attended);
  const { everyone, people, waStatus, waOf, refetch } = data;

  const patchFilters = useCallback(
    (patch: Partial<Filters>) => setFilters((prev) => ({ ...prev, ...patch })),
    []
  );

  const selected = useMemo(
    () => everyone.find((p) => p.key === selectedKey) ?? null,
    [everyone, selectedKey]
  );
  const selectPerson = useCallback((p: PersonRow) => {
    setSelectedKey(p.key);
    setDrawerOpen(true);
  }, []);
  const closeDetail = useCallback(() => setDrawerOpen(false), []);

  /** Marca como atendidas; si ya lo estaban todas, les quita la marca. */
  const attend = useCallback(
    (keys: string[]) => {
      const already = keys.every((k) => isAttended(k));
      mark(keys, !already);
      remove(keys);
    },
    [isAttended, mark, remove]
  );

  /** Abre la confirmación del envío; nada sale hasta aceptarla. */
  const askSend = useCallback(
    (targets: PersonRow[]) => setBatch(buildSendBatch(targets, waStatus)),
    [waStatus]
  );

  const download = () => downloadMatrixCsv(people.flatMap((p) => p.rows), filters.range);

  return (
    <Container
      maxWidth={customization.stretch ? false : 'xl'}
      sx={{ pt: { xs: 1, sm: 1.5 }, pb: { xs: 2, sm: 3 } }}
    >
      <Stack gap={2}>
        <PageHeader
          eyebrow="Campañas"
          title="Matriz RCS"
          description="Las personas que hicieron un pedido o una lista de compras, tienda por tienda: en qué va cada una y cómo contactarla."
          actions={
            <Stack
              direction="row"
              gap={1}
              flexWrap="wrap"
            >
              <Button
                startIcon={<RefreshRounded sx={{ fontSize: 18 }} />}
                onClick={refetch}
                sx={kitButton.outline}
              >
                Actualizar
              </Button>
              <Button
                startIcon={<DownloadRounded sx={{ fontSize: 18 }} />}
                onClick={download}
                sx={kitButton.outline}
              >
                Descargar lista
              </Button>
              <Button
                startIcon={<WhatsApp sx={{ fontSize: 18 }} />}
                disabled={!people.some((p) => p.phone)}
                onClick={() => askSend(checked.size ? people.filter((p) => checked.has(p.key)) : people)}
                sx={kitButton.primary}
              >
                {checked.size ? `Enviar WhatsApp a ${checked.size}` : 'Enviar WhatsApp a todas'}
              </Button>
            </Stack>
          }
        />

        <MatrixSummary
          summary={data.summary}
          loading={data.loading}
        />

        <Box>
          <MatrixFilters
            filters={filters}
            stores={data.stores}
            waCounts={data.waCounts}
            onChange={patchFilters}
          />
          {/* El renglón de la barra existe siempre: si aparece y desaparece, la página salta. */}
          <Box sx={{ height: 3, mt: 0.75, px: 1 }}>
            {data.fetching && (
              <LinearProgress
                aria-label="Actualizando"
                sx={{ height: 3, borderRadius: 2 }}
              />
            )}
          </Box>
        </Box>

        {data.failed ? (
          <Notice
            tone="error"
            action={
              <Button
                onClick={refetch}
                sx={kitButton.outline}
              >
                Volver a intentar
              </Button>
            }
          >
            No se pudo cargar la información. Espera unos segundos y vuelve a intentar.
          </Notice>
        ) : (
          <>
            {data.capped && (
              <Notice tone="info">
                Este período tiene más de 5,000 pedidos y listas: solo se ven los más recientes. Elige un
                período más corto para verlos todos.
              </Notice>
            )}
            {data.listsFailed && (
              <Notice tone="warning">
                No se pudieron cargar las listas de compras. Por ahora solo se ven los pedidos.
              </Notice>
            )}

            <Box
              sx={{
                display: 'grid',
                gap: 2,
                alignItems: 'start',
                gridTemplateColumns: {
                  xs: 'minmax(0, 1fr)',
                  md: '280px minmax(0, 1fr)',
                  xl: '320px minmax(0, 1fr)',
                },
              }}
            >
              {/* En el teléfono la tienda se elige en los filtros de arriba. */}
              <Box sx={{ display: { xs: 'none', md: 'block' }, position: 'sticky', top: headerOffsetPlus(12) }}>
                <StoreRail
                  stores={data.stores}
                  totalPeople={everyone.length}
                  value={filters.store}
                  info={data.storeInfo}
                  onChange={(store) => patchFilters({ store })}
                />
              </Box>

              {data.loading ? (
                <Stack gap={1}>
                  {[0, 1, 2, 3].map((i) => (
                    <Skeleton
                      key={i}
                      variant="rounded"
                      height={64}
                      sx={{ borderRadius: '14px' }}
                    />
                  ))}
                </Stack>
              ) : (
                <PersonQueue
                  people={people}
                  selectedKey={selectedKey}
                  onSelect={selectPerson}
                  checked={checked}
                  onToggleCheck={toggle}
                  onCheckMany={toggleMany}
                  onClearChecks={clear}
                  onAttend={attend}
                  onBulkSend={askSend}
                  waOf={data.waFor}
                />
              )}
            </Box>
          </>
        )}
      </Stack>

      {/* La ficha se abre al costado, sobre la lista: a pantalla completa en el teléfono. */}
      <Drawer
        anchor="right"
        open={drawerOpen && !!selected}
        onClose={closeDetail}
        PaperProps={{ sx: { width: { xs: '100%', sm: 440 }, maxWidth: '100%' } }}
      >
        <PersonDetail
          person={selected}
          attended={!!selected && isAttended(selected.key)}
          note={selected ? notes[selected.key] : ''}
          onNote={(text) => selected && setNote(selected.key, text)}
          onAttend={() => selected && attend([selected.key])}
          onChanged={refetch}
          onClose={closeDetail}
          waState={selected ? waOf(selected) : undefined}
          onSendBot={selected?.phone ? () => askSend([selected]) : undefined}
        />
      </Drawer>

      {batch && (
        <SendWaDialog
          batch={batch}
          onClose={() => setBatch(null)}
        />
      )}
    </Container>
  );
}
