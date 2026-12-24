'use client';

import {
  EmptyBlock,
  PageHeader,
  PanelCard,
  Segmented,
  StatusPill,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { useConfirm } from '@/components/base/confirm';
import type { AudienceRefillRow } from '@/services/audienceExperiment.service';
import { Alert, Box, Button, Skeleton, Stack } from '@mui/material';
import { useState } from 'react';
import {
  monthLabel,
  num,
  REFILL_TABS,
  refillTotals,
  runBlockedReason,
  type RefillTab,
} from './refill-model';
import RefillSettings from './refill-settings';
import RefillSources from './refill-sources';
import RefillStats from './refill-stats';
import RefillStores from './refill-stores';
import {
  useAudienceRefill,
  useRunRefill,
  useSaveRefillSettings,
  useUndoRefill,
} from './use-audience-refill';

const countOf = (n: number, one: string, many: string) =>
  n === 1 ? `1 ${one}` : `${num(n)} ${many}`;

/**
 * Relleno de audiencia. Lo que una tienda pierde por depuración en el mes se repone
 * (+extra %) con clientes de tiendas inactivas, repartido día a día. Los agregados
 * cuentan en la audiencia y en el costo de la tienda, pero no reciben mensajes, y se
 * pueden quitar. Es el único archivo de la carpeta que conoce las consultas.
 */
export default function AudienceExperiment() {
  const confirm = useConfirm();
  const [pickedTab, setPickedTab] = useState<RefillTab | null>(null);

  const refill = useAudienceRefill();
  const save = useSaveRefillSettings();
  const run = useRunRefill();
  const undo = useUndoRefill();

  const config = refill.data?.config;
  const result = refill.data?.result ?? null;
  // Sin plan todavía no hay nada que mirar: se empieza por los ajustes.
  const tab = pickedTab ?? (result ? 'stores' : 'settings');
  const totals = result ? refillTotals(result.stores) : null;
  const ranToday = result ? config?.lastRunDay === result.day : false;

  const askRun = () => {
    if (!result || !totals) return;
    void confirm({
      title: '¿Reponer ahora lo que toca hoy?',
      description:
        'Se agregan clientes de las tiendas de origen a las tiendas que perdieron clientes este mes. Cuentan en su audiencia y en el costo de sus campañas, pero no reciben mensajes. Sólo se puede hacer una vez al día.',
      details: [
        ['Se agregan', countOf(totals.today, 'cliente', 'clientes')],
        ['Los reciben', countOf(totals.storesToday, 'tienda', 'tiendas')],
        ['Salen de', countOf(result.sources.length, 'tienda de origen', 'tiendas de origen')],
      ],
      confirmLabel: 'Sí, reponer',
      cancelLabel: 'No, todavía no',
      severity: 'primary',
    }).then((ok) => ok && run.mutate());
  };

  const askUndo = (store: AudienceRefillRow) => {
    if (!result) return;
    void confirm({
      title: '¿Quitarle los clientes repuestos?',
      description:
        'Esos clientes dejan de contar en la audiencia de la tienda. Si el relleno sigue encendido, se le vuelven a reponer en los días que siguen.',
      details: [
        ['Tienda', store.name],
        ['Mes', monthLabel(result.period)],
        ['Se quitan', countOf(store.added, 'cliente', 'clientes')],
      ],
      confirmLabel: 'Sí, quitarlos',
      cancelLabel: 'No, dejarlos',
      severity: 'error',
    }).then((ok) => ok && undo.mutate({ storeId: store.storeId, period: result.period }));
  };

  return (
    <Stack gap={2}>
      <PageHeader
        eyebrow="Campañas"
        title="Relleno de audiencia"
        description="Cuando una tienda pierde clientes en el mes, aquí se le reponen con clientes de tiendas inactivas, un poco cada día."
      />

      {refill.isLoading && (
        <Stack
          gap={2}
          aria-busy
          aria-label="Cargando el relleno de audiencia"
        >
          <Skeleton
            variant="rounded"
            height={84}
          />
          <Skeleton
            variant="rounded"
            height={320}
          />
        </Stack>
      )}

      {!refill.isLoading && (refill.isError || !config) && (
        <Alert
          severity="error"
          sx={{ fontSize: 13 }}
          action={
            <Button
              color="inherit"
              size="small"
              onClick={() => void refill.refetch()}
            >
              Reintentar
            </Button>
          }
        >
          No se pudo cargar el relleno de audiencia. Inténtalo de nuevo.
        </Alert>
      )}

      {!refill.isLoading && !refill.isError && config && (
        <>
          <Stack
            gap={2}
            sx={{ opacity: refill.isFetching ? 0.6 : 1, transition: 'opacity .2s' }}
          >
            {totals && (
              <RefillStats
                totals={totals}
                active={config.active}
                ranToday={ranToday}
              />
            )}

            <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.25 }}>
              <Segmented
                ariaLabel="Qué ver del relleno"
                value={tab}
                onChange={setPickedTab}
                options={REFILL_TABS}
              />
              <StatusPill
                label={config.active ? 'Relleno encendido' : 'Relleno apagado'}
                tone={config.active ? 'success' : 'neutral'}
              />
            </Box>

            {tab === 'stores' &&
              (result && totals ? (
                <RefillStores
                  result={result}
                  totals={totals}
                  blockedReason={runBlockedReason({
                    active: config.active,
                    ranToday,
                    today: totals.today,
                  })}
                  running={run.isPending}
                  onRun={askRun}
                  undoing={undo.isPending}
                  onUndo={askUndo}
                />
              ) : (
                <PanelCard>
                  <EmptyBlock
                    title="Todavía no hay de dónde reponer"
                    hint="Ve a Ajustes, elige al menos una tienda de origen y guarda."
                  />
                </PanelCard>
              ))}

            {tab === 'sources' && <RefillSources sources={result?.sources ?? []} />}
          </Stack>

          {/* Escondido y no desmontado: cambiar de pestaña no borra lo que se estaba escribiendo. */}
          <Box hidden={tab !== 'settings'}>
            <RefillSettings
              key={config.updatedAt ?? 'new'}
              config={config}
              saving={save.isPending}
              onSubmit={(dto) => save.mutate(dto)}
            />
          </Box>
        </>
      )}
    </Stack>
  );
}
