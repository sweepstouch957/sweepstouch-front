'use client';

import * as React from 'react';
import {
  alpha, Box, Chip, CircularProgress, Divider, IconButton, Stack, Tooltip, Typography,
  useMediaQuery, useTheme,
} from '@mui/material';
import { FiberManualRecord, LabelOutlined, PhoneAndroid, Refresh, SettingsRemote } from '@mui/icons-material';
import { useConfirm } from '@/components/base/confirm';
import {
  useBatteryReport, useKioskDevices, useNotifyBatteryAlerts, useSaveKioskAlias,
} from '@/hooks/fetching/kiosk/useKioskDevices';
import type { KioskDevice } from '@/services/kiosk.service';
import { tint, tintBorder } from '@/theme/semantic';
import { apiErrorMessage } from '@/utils/api-error';
import { BatteryAlertBanner } from './BatteryAlertBanner';
import { BatteryNotifyDialog } from './BatteryNotifyDialog';
import { FleetActionsBar } from './FleetActionsBar';
import { KioskAliasDialog } from './KioskAliasDialog';
import { KioskDeviceDetail } from './KioskDeviceDetail';
import { KioskDeviceList } from './KioskDeviceList';
import { KioskPanelEmpty, KioskPanelError, KioskPanelSkeleton } from './KioskPanelStates';
import type { ActionDef, ActivityEntry, DeviceFilter } from './kiosk-constants';
import { useKioskActions } from './use-kiosk-actions';
import { useKioskScreenshotView } from './use-kiosk-screenshot';

interface Props {
  storeId: string;
  /** Slug de la tienda: con él (más la caja) se nombran sus tablets en Kiosk Manager. */
  slug?: string;
  /** Alias guardado (Store.kioskTag) para tablets nombradas distinto al slug. */
  alias?: string;
}

const NO_DEVICES: KioskDevice[] = [];
const NO_ENTRIES: ActivityEntry[] = [];

/**
 * Shell del control de tablets: queries, mutations y estado de pantalla.
 * Lo que se dibuja vive en los componentes de esta carpeta, todos por props.
 */
export function KioskTabletPanel({ storeId, slug, alias }: Props) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const confirm = useConfirm();

  const { data: devices = NO_DEVICES, isLoading, error, refetch, isFetching } = useKioskDevices(storeId);
  const battery = useBatteryReport(storeId, devices.length > 0);
  const notifyBattery = useNotifyBatteryAlerts(storeId);
  const saveAlias = useSaveKioskAlias(storeId);

  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [filter, setFilter] = React.useState<DeviceFilter>('all');
  const [dialog, setDialog] = React.useState<'alias' | 'notify' | null>(null);
  const closeDialog = () => setDialog(null);

  const filteredDevices = React.useMemo(() => {
    if (filter === 'online') return devices.filter((d) => d.online);
    if (filter === 'offline') return devices.filter((d) => !d.online);
    return devices;
  }, [devices, filter]);

  // Derivado, no estado: si la tablet elegida sale de la lista (o del filtro)
  // se muestra la primera que haya en vez de un panel vacío para siempre.
  const selectedDevice = React.useMemo(
    () => filteredDevices.find((d) => d.identifier === selectedId) ?? filteredDevices[0] ?? null,
    [filteredDevices, selectedId]
  );
  const online = React.useMemo(() => devices.filter((d) => d.online).length, [devices]);

  const capture = useKioskScreenshotView(storeId, selectedDevice?.identifier ?? null);
  const actions = useKioskActions(storeId, devices, capture.startCapture);

  /** Las órdenes con `confirm` (reinicios, borrados) se confirman antes de enviarse. */
  const confirmThen = async (def: ActionDef, scope: string, run: () => void) => {
    if (def.confirm) {
      const ok = await confirm({
        title: `${def.label} · ${scope}`,
        description: def.confirm,
        severity: def.color === 'error' ? 'error' : 'warning',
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
    closeDialog();
    confirm({
      title: '¿Quitar el alias de las tablets?',
      description:
        `Sin el alias «${alias ?? ''}», esta tienda sólo mostrará las tablets cuyo nombre en Kiosk Manager ` +
        'empieza con su slug. Las que hoy aparecen gracias al alias dejarán de verse aquí hasta que lo ' +
        'vuelvas a escribir. Las tablets siguen funcionando igual en la tienda.',
      severity: 'error',
      confirmLabel: 'Quitar alias',
      action: () => saveAlias.mutateAsync(null),
    });
  };

  const refreshAll = () => {
    refetch();
    battery.refetch();
  };

  const dialogs = (
    <>
      {dialog === 'alias' && (
        <KioskAliasDialog
          slug={slug}
          alias={alias}
          saving={saveAlias.isPending}
          onSave={(value) => saveAlias.mutate(value, { onSuccess: closeDialog })}
          onRemove={handleRemoveAlias}
          onClose={closeDialog}
        />
      )}
      {dialog === 'notify' && (
        <BatteryNotifyDialog
          alertCount={battery.data?.alertCount ?? 0}
          loading={notifyBattery.isPending}
          onSubmit={(phone) => notifyBattery.mutate(phone, { onSuccess: closeDialog })}
          onClose={closeDialog}
        />
      )}
    </>
  );

  if (isLoading) return <KioskPanelSkeleton />;

  if (error) {
    return (
      <>
        <KioskPanelError
          message={apiErrorMessage(error, error.message || 'Error desconocido')}
          onRetry={() => refetch()}
          onEditAlias={() => setDialog('alias')}
        />
        {dialogs}
      </>
    );
  }

  if (devices.length === 0) {
    return (
      <>
        <KioskPanelEmpty slug={slug}
alias={alias}
onEditAlias={() => setDialog('alias')} />
        {dialogs}
      </>
    );
  }

  const chipSx = { fontWeight: 700, fontSize: '0.68rem', height: 24 };
  const headerButtonSx = { border: `1px solid ${theme.palette.divider}`, borderRadius: 1.5, width: 32, height: 32 };

  return (
    <Box>
      {/* ── Header ── */}
      <Stack direction="row"
alignItems="center"
justifyContent="space-between"
mb={2.5}
flexWrap="wrap"
gap={1.5}>
        <Stack direction="row"
alignItems="center"
spacing={1.5}>
          <Box sx={{
            width: 40, height: 40, borderRadius: 2,
            background: `linear-gradient(135deg, ${tint(theme, 'success', 0.15)}, ${tint(theme, 'info', 0.08)})`,
            border: `1px solid ${tintBorder(theme, 'success', 0.22)}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <SettingsRemote sx={{ fontSize: 22, color: 'success.main' }} />
          </Box>
          <Box>
            <Stack direction="row"
alignItems="center"
spacing={1}>
              <Typography variant="subtitle1"
fontWeight={800}
sx={{ letterSpacing: '-0.02em', color: 'text.primary' }}>
                Control de tablets
              </Typography>
              {isFetching && <CircularProgress size={12}
sx={{ color: 'info.main' }} />}
            </Stack>
            <Typography sx={{ fontSize: '0.7rem', color: theme.palette.text.disabled }}>
              Gestión remota · se actualiza cada 2 minutos
            </Typography>
          </Box>
        </Stack>

        <Stack direction="row"
alignItems="center"
spacing={1}>
          <Chip
            icon={<FiberManualRecord sx={{ fontSize: '8px !important', color: `${theme.palette.success.main} !important` }} />}
            label={`${online} en línea`}
size="small"
            sx={{ ...chipSx, bgcolor: tint(theme, 'success', 0.08), color: 'success.main', border: `1px solid ${tintBorder(theme, 'success', 0.18)}` }}
          />
          <Chip
            icon={<FiberManualRecord sx={{ fontSize: '8px !important', color: `${theme.palette.text.disabled} !important` }} />}
            label={`${devices.length - online} sin conexión`}
size="small"
            sx={{ ...chipSx, bgcolor: alpha(theme.palette.text.primary, 0.06), color: theme.palette.text.secondary, border: `1px solid ${theme.palette.divider}` }}
          />
          <Tooltip title="Actualizar tablets y batería">
            <span style={{ display: 'inline-flex' }}>
              <IconButton size="small"
onClick={refreshAll}
disabled={isFetching}
sx={headerButtonSx}
aria-label="Actualizar tablets">
                <Refresh sx={{
                  fontSize: 16,
                  animation: isFetching ? 'spin-refresh 1s linear infinite' : 'none',
                  '@keyframes spin-refresh': { '100%': { transform: 'rotate(360deg)' } },
                }} />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={alias ? `Alias de las tablets: ${alias}` : 'Alias de las tablets (si su nombre no coincide con el slug)'}
arrow>
            <IconButton size="small"
onClick={() => setDialog('alias')}
sx={headerButtonSx}
aria-label="Alias de las tablets">
              <LabelOutlined sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>
        </Stack>
      </Stack>

      <BatteryAlertBanner
        report={battery.data}
        isLoading={battery.isLoading}
        isFetching={battery.isFetching}
        fileTag={slug || storeId}
        onRefresh={() => battery.refetch()}
        onNotify={() => setDialog('notify')}
      />

      <FleetActionsBar
        deviceCount={devices.length}
        loadingAction={actions.groupLoadingAction}
        onAction={handleGroupAction}
      />

      {/* ── Lista + detalle ── */}
      <Box sx={{ display: 'flex', gap: 2, flexDirection: isMobile ? 'column' : 'row' }}>
        <KioskDeviceList
          devices={filteredDevices}
          selectedId={selectedDevice?.identifier ?? null}
          filter={filter}
          isMobile={isMobile}
          onFilterChange={setFilter}
          onSelect={setSelectedId}
        />

        {!isMobile && <Divider orientation="vertical"
flexItem />}

        <Box sx={{ flex: 1, minWidth: 0 }}>
          {selectedDevice ? (
            <KioskDeviceDetail
              device={selectedDevice}
              onAction={handleDeviceAction}
              loadingAction={actions.loadingDevice[selectedDevice.identifier] ?? null}
              activityLog={actions.activityLog[selectedDevice.identifier] ?? NO_ENTRIES}
              screenshot={capture.screenshot}
              onClearScreenshot={capture.hide}
              onImgError={capture.onImgError}
            />
          ) : (
            <Box sx={{
              height: 400, display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexDirection: 'column', gap: 1.5, borderRadius: 3,
              border: `1px dashed ${theme.palette.divider}`,
              background: alpha(theme.palette.text.primary, 0.01),
            }}>
              <PhoneAndroid sx={{ fontSize: 40, color: theme.palette.text.disabled }} />
              <Typography sx={{ fontSize: '0.8rem', color: theme.palette.text.disabled }}>
                Ninguna tablet en este filtro
              </Typography>
            </Box>
          )}
        </Box>
      </Box>

      {dialogs}
    </Box>
  );
}
