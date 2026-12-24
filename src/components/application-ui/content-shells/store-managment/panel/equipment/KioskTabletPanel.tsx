'use client';

import * as React from 'react';
import { Box, Button, CircularProgress, Stack } from '@mui/material';
import { useConfirm } from '@/components/base/confirm';
import {
  useBatteryReport, useKioskDevices, useNotifyBatteryAlerts, useSaveKioskAlias,
} from '@/hooks/fetching/kiosk/useKioskDevices';
import type { KioskDevice } from '@/services/kiosk.service';
import { apiErrorMessage } from '@/utils/api-error';
import { kitButton, StatRow, StatTile } from '../../panel-kit';
import { SectionActions } from '../../SectionFrame';
import { BatteryAlertBanner, exportBatteryCsv } from './BatteryAlertBanner';
import { BatteryNotifyDialog } from './BatteryNotifyDialog';
import { FleetActionsBar } from './FleetActionsBar';
import { KioskAliasCard } from './KioskAliasCard';
import { KioskDeviceDetail } from './KioskDeviceDetail';
import { KioskDeviceTable } from './KioskDeviceTable';
import { KioskPanelEmpty, KioskPanelError, KioskPanelSkeleton } from './KioskPanelStates';
import {
  isBatteryAlert, LOW_BATTERY, type ActionDef, type ActivityEntry, type DeviceFilter,
} from './kiosk-constants';
import { useKioskActions } from './use-kiosk-actions';
import { useKioskScreenshotView } from './use-kiosk-screenshot';

interface Props {
  storeId: string;
  /** Slug de la tienda: con él (más la caja) se nombran sus tablets en Kiosk Manager. */
  slug?: string;
  /** Nombre alternativo guardado (Store.kioskTag) para tablets nombradas distinto al slug. */
  alias?: string;
  /** Lo que va entre la tabla de tablets y «¿No aparece una tablet?» (el inventario). */
  children?: React.ReactNode;
}

const NO_DEVICES: KioskDevice[] = [];
const NO_ENTRIES: ActivityEntry[] = [];

/**
 * Shell de las tablets: queries, mutations y estado de pantalla.
 * Lo que se dibuja vive en los componentes de esta carpeta, todos por props.
 */
export function KioskTabletPanel({ storeId, slug, alias, children }: Props) {
  const confirm = useConfirm();

  const { data: devices = NO_DEVICES, isLoading, error, refetch, isFetching } = useKioskDevices(storeId);
  const battery = useBatteryReport(storeId, devices.length > 0);
  const notifyBattery = useNotifyBatteryAlerts(storeId);
  const saveAlias = useSaveKioskAlias(storeId);

  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [filter, setFilter] = React.useState<DeviceFilter>('all');
  const [fleetOpen, setFleetOpen] = React.useState(false);
  const [notifyOpen, setNotifyOpen] = React.useState(false);

  const filteredDevices = React.useMemo(() => {
    if (filter === 'online') return devices.filter((d) => d.online);
    if (filter === 'offline') return devices.filter((d) => !d.online);
    return devices;
  }, [devices, filter]);

  // Derivado, no estado: si la tablet elegida sale de la lista (o del filtro)
  // se muestra la primera que haya en vez de un detalle vacío para siempre.
  const selectedDevice = React.useMemo(
    () => filteredDevices.find((d) => d.identifier === selectedId) ?? filteredDevices[0] ?? null,
    [filteredDevices, selectedId]
  );
  const online = React.useMemo(() => devices.filter((d) => d.online).length, [devices]);
  const lowBattery = React.useMemo(
    () => devices.filter((d) => d.online && d.batteryLevel < LOW_BATTERY).length,
    [devices]
  );
  // El reporte de batería manda; si todavía no llegó (o falló), sale de las propias tablets.
  const alerts = battery.data?.alerts ?? devices.filter(isBatteryAlert);

  const capture = useKioskScreenshotView(storeId, selectedDevice?.identifier ?? null);
  const actions = useKioskActions(storeId, devices, capture.startCapture);

  /** Las órdenes con `confirm` (reinicios, borrados) se confirman antes de enviarse. */
  const confirmThen = async (def: ActionDef, scope: string, run: () => void) => {
    if (def.confirm) {
      const ok = await confirm({
        title: `${def.label} · ${scope}`,
        description: def.confirm,
        severity: def.danger ? 'error' : 'warning',
        confirmLabel: def.label,
      });
      if (!ok) return;
    }
    run();
  };

  const handleDeviceAction = (identifier: string, def: ActionDef) =>
    confirmThen(def, 'esta tablet', () => actions.runDeviceAction({ action: def.action, identifier }));

  const handleGroupAction = (def: ActionDef) =>
    confirmThen(def, `${devices.length} tablets`, () => actions.runGroupAction(def.action));

  const handleRemoveAlias = () => {
    confirm({
      title: '¿Quitar el nombre alternativo?',
      description:
        `Sin el nombre «${alias ?? ''}», esta tienda sólo mostrará las tablets cuyo nombre ` +
        'empieza con el de la tienda. Las que hoy aparecen gracias a ese nombre dejarán de verse aquí ' +
        'hasta que lo vuelvas a escribir. Las tablets siguen funcionando igual en la tienda.',
      severity: 'error',
      confirmLabel: 'Quitar nombre',
      action: () => saveAlias.mutateAsync(null),
    });
  };

  const hasDevices = devices.length > 0;

  const refreshAll = () => {
    refetch();
    // Sin tablets el reporte de batería está apagado: no se pide.
    if (hasDevices) battery.refetch();
  };

  const report = battery.data;

  return (
    <Stack gap={2}>
      <SectionActions>
        <Button
          onClick={refreshAll}
          disabled={isFetching}
          startIcon={
            isFetching ? (
              <CircularProgress
                size={14}
                color="inherit"
              />
            ) : undefined
          }
          sx={kitButton.outline}
        >
          Actualizar ahora
        </Button>
        {hasDevices && (
          <Button
            aria-expanded={fleetOpen}
            onClick={() => setFleetOpen((open) => !open)}
            sx={kitButton.primary}
          >
            Acciones para todas
          </Button>
        )}
      </SectionActions>

      {hasDevices && (
        <>
          <FleetActionsBar
            open={fleetOpen}
            deviceCount={devices.length}
            loadingAction={actions.groupLoadingAction}
            onAction={handleGroupAction}
          />

          <StatRow>
            <StatTile
              label="Tablets"
              value={devices.length}
            />
            <StatTile
              label="En línea"
              value={online}
            />
            <StatTile
              label="Sin conexión"
              value={devices.length - online}
              tone={devices.length - online > 0 ? 'error' : 'neutral'}
            />
            <StatTile
              label="Batería baja"
              value={lowBattery}
              hint={`Menos de ${LOW_BATTERY}%`}
              tone={lowBattery > 0 ? 'warning' : 'neutral'}
            />
          </StatRow>

          <BatteryAlertBanner
            alerts={alerts}
            onNotify={() => setNotifyOpen(true)}
          />
        </>
      )}

      {/* En pantallas angostas el detalle va justo debajo de la tabla (ver `order`),
          no al final de la página: se toca una fila y su pantalla queda a la vista. */}
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', lg: 'row' },
          alignItems: { lg: 'flex-start' },
          gap: 2,
        }}
      >
        <Box
          sx={{
            display: { xs: 'contents', lg: 'flex' },
            flexDirection: 'column',
            gap: 2,
            flex: '1 1 0',
            minWidth: 0,
          }}
        >
          <Box sx={{ order: 1, minWidth: 0 }}>
            {isLoading ? (
              <KioskPanelSkeleton />
            ) : error ? (
              <KioskPanelError
                message={apiErrorMessage(error, error.message || 'Error desconocido')}
                onRetry={() => refetch()}
              />
            ) : !hasDevices ? (
              <KioskPanelEmpty alias={alias} />
            ) : (
              <KioskDeviceTable
                devices={filteredDevices}
                selectedId={selectedDevice?.identifier ?? null}
                filter={filter}
                onFilterChange={setFilter}
                onSelect={setSelectedId}
                onExport={
                  report?.devices.length ? () => exportBatteryCsv(report, slug || storeId) : undefined
                }
              />
            )}
          </Box>

          {children && <Box sx={{ order: 3, minWidth: 0 }}>{children}</Box>}

          <Box sx={{ order: 4, minWidth: 0 }}>
            <KioskAliasCard
              key={alias ?? ''}
              slug={slug}
              alias={alias}
              saving={saveAlias.isPending}
              onSave={(value) => saveAlias.mutate(value)}
              onRemove={handleRemoveAlias}
            />
          </Box>
        </Box>

        {selectedDevice && (
          <Box sx={{ order: 2, width: { lg: 360 }, flexShrink: 0, minWidth: 0 }}>
            <KioskDeviceDetail
              device={selectedDevice}
              onAction={handleDeviceAction}
              loadingAction={actions.loadingDevice[selectedDevice.identifier] ?? null}
              activityLog={actions.activityLog[selectedDevice.identifier] ?? NO_ENTRIES}
              screenshot={capture.screenshot}
              onImgError={capture.onImgError}
            />
          </Box>
        )}
      </Box>

      {notifyOpen && (
        <BatteryNotifyDialog
          alertCount={battery.data?.alertCount ?? alerts.length}
          loading={notifyBattery.isPending}
          onSubmit={(phone) => notifyBattery.mutate(phone, { onSuccess: () => setNotifyOpen(false) })}
          onClose={() => setNotifyOpen(false)}
        />
      )}
    </Stack>
  );
}
