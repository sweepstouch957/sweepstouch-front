import { useCallback, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { kioskKeys } from '@/hooks/fetching/kiosk/useKioskDevices';
import {
  deviceAction,
  groupDeviceAction,
  type DeviceActionName,
  type KioskDevice,
} from '@/services/kiosk.service';
import { apiErrorMessage } from '@/utils/api-error';
import { ACTION_LABELS, cajaLabel, type ActivityEntry } from './kiosk-constants';

const LOG_LIMIT = 25;
/** La tablet tarda unos segundos en reportar su nuevo estado. */
const REFRESH_DELAY_MS = 4000;

interface DeviceActionVars {
  action: DeviceActionName;
  identifier: string;
}

const newEntry = (action: DeviceActionName, patch: Partial<ActivityEntry> = {}): ActivityEntry => ({
  id: `${Date.now()}-${Math.random()}`,
  action,
  label: ACTION_LABELS[action],
  timestamp: new Date(),
  status: 'pending',
  ...patch,
});

/**
 * Órdenes a las tablets (una o todas) con su registro por tablet.
 * «Enviada» significa que Kiosk Manager aceptó la orden, no que la tablet ya la ejecutó.
 */
export function useKioskActions(
  storeId: string,
  devices: KioskDevice[],
  onScreenshotRequested: (identifier: string, startedAt: number) => void
) {
  const qc = useQueryClient();
  const [activityLog, setActivityLog] = useState<Record<string, ActivityEntry[]>>({});
  const [loadingDevice, setLoadingDevice] = useState<Record<string, DeviceActionName | null>>({});

  const addEntry = useCallback((identifier: string, entry: ActivityEntry) => {
    setActivityLog((prev) => ({
      ...prev,
      [identifier]: [entry, ...(prev[identifier] ?? [])].slice(0, LOG_LIMIT),
    }));
  }, []);

  const settleEntry = useCallback((identifier: string, entryId: string, patch: Partial<ActivityEntry>) => {
    setActivityLog((prev) => ({
      ...prev,
      [identifier]: (prev[identifier] ?? []).map((e) => (e.id === entryId ? { ...e, ...patch } : e)),
    }));
  }, []);

  const refreshSoon = useCallback(() => {
    setTimeout(() => {
      qc.invalidateQueries({ queryKey: kioskKeys.devices(storeId) });
      qc.invalidateQueries({ queryKey: kioskKeys.batteryReport(storeId) });
    }, REFRESH_DELAY_MS);
  }, [qc, storeId]);

  const deviceMutation = useMutation({
    mutationFn: ({ action, identifier }: DeviceActionVars) => deviceAction(storeId, action, identifier),
    onMutate: ({ action, identifier }) => {
      const entry = newEntry(action);
      addEntry(identifier, entry);
      setLoadingDevice((prev) => ({ ...prev, [identifier]: action }));
      return { entryId: entry.id, startedAt: Date.now() };
    },
    onSuccess: (_data, { action, identifier }, ctx) => {
      toast.success(`${ACTION_LABELS[action]}: orden enviada`);
      settleEntry(identifier, ctx.entryId, { status: 'success' });
      if (action === 'screenshot') onScreenshotRequested(identifier, ctx.startedAt);
      refreshSoon();
    },
    onError: (err, { identifier }, ctx) => {
      const msg = apiErrorMessage(err, 'No se pudo enviar la orden');
      toast.error(msg);
      if (ctx) settleEntry(identifier, ctx.entryId, { status: 'error', errorMsg: msg });
    },
    onSettled: (_data, _err, { identifier }) => {
      setLoadingDevice((prev) => ({ ...prev, [identifier]: null }));
    },
  });

  const groupMutation = useMutation({
    mutationFn: (action: DeviceActionName) => groupDeviceAction(storeId, action),
    onSuccess: (response, action) => {
      const label = ACTION_LABELS[action];
      const results = response.data ?? [];
      const failed = results.filter((r) => !r.ok);
      const total = results.length;

      // Cada tablet responde por separado: el resultado real va a su registro.
      results.forEach((r) =>
        addEntry(
          r.identifier,
          newEntry(action, {
            label: `${label} (en grupo)`,
            status: r.ok ? 'success' : 'error',
            errorMsg: r.ok ? undefined : r.error || 'La tablet no recibió la orden',
          })
        )
      );

      if (total === 0) {
        toast.error('Esta tienda no tiene tablets a las que enviar la orden');
      } else if (failed.length === 0) {
        toast.success(`${label}: orden enviada a ${total} tablet${total === 1 ? '' : 's'}`);
      } else if (failed.length === total) {
        toast.error(`${label}: no se pudo enviar a ninguna de las ${total} tablets`);
      } else {
        const names = failed
          .map((r) => cajaLabel(devices.find((d) => d.identifier === r.identifier)?.name))
          .join(', ');
        toast.error(`${label}: enviada a ${total - failed.length} de ${total} tablets. Fallaron: ${names}`, {
          duration: 8000,
        });
      }
      refreshSoon();
    },
    onError: (err) => toast.error(apiErrorMessage(err, 'No se pudo enviar la orden en grupo')),
  });

  return {
    activityLog,
    loadingDevice,
    runDeviceAction: deviceMutation.mutate,
    runGroupAction: groupMutation.mutate,
    groupLoadingAction: groupMutation.isPending ? (groupMutation.variables ?? null) : null,
  };
}
