/**
 * hooks/fetching/kiosk/useKioskDevices.ts
 * React Query hooks for Android Kiosk Remote Management API.
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';

import {
  clearKioskTag,
  getBatteryReport,
  getKioskConfigurations,
  getKioskDevices,
  getKioskFileSets,
  getKioskScreenshot,
  notifyBatteryAlerts,
  patchKioskConfiguration,
  patchKioskDevice,
  pushToDevice,
  setKioskAlias,
  type BatteryReport,
  type KioskConfiguration,
  type KioskDevice,
  type KioskFileset,
  type KioskScreenshot,
  type PushType,
} from '@/services/kiosk.service';
import { apiErrorMessage } from '@/utils/api-error';

// ─── Query keys ──────────────────────────────────────────────────────────────

export const kioskKeys = {
  devices:        (storeId: string) => ['kiosk', storeId, 'devices']        as const,
  device:         (storeId: string, id: string) => ['kiosk', storeId, 'device', id] as const,
  configurations: (storeId: string) => ['kiosk', storeId, 'configurations'] as const,
  filesets:       (storeId: string) => ['kiosk', storeId, 'filesets']       as const,
  batteryReport:  (storeId: string) => ['kiosk', storeId, 'battery-report'] as const,
  screenshot:     (storeId: string, id: string) => ['kiosk', storeId, 'screenshot', id] as const,
};

// ─── Devices ─────────────────────────────────────────────────────────────────

/** Fetch all kiosk devices linked to this store account */
export function useKioskDevices(storeId: string, enabled = true) {
  return useQuery<KioskDevice[]>({
    queryKey: kioskKeys.devices(storeId),
    queryFn:  () => getKioskDevices(storeId),
    enabled:  !!storeId && enabled,
    staleTime: 1000 * 60 * 2, // 2 min — devices status can change often
    refetchInterval: 1000 * 60 * 2, // auto-refresh every 2 min
  });
}

/** Patch a single device */
export function usePatchKioskDevice(storeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ identifier, payload }: {
      identifier: string;
      payload: Partial<Pick<KioskDevice, 'name'> & { configurationid: number }>;
    }) => patchKioskDevice(storeId, identifier, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: kioskKeys.devices(storeId) });
    },
  });
}

// ─── Push / Actions ───────────────────────────────────────────────────────────

/** Send a push action to a specific device. Returns mutation. */
export function usePushToDevice(storeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ identifier, type }: { identifier: string; type: PushType }) =>
      pushToDevice(storeId, identifier, type),
    onSuccess: () => {
      // Refresh device statuses after action
      setTimeout(() => {
        qc.invalidateQueries({ queryKey: kioskKeys.devices(storeId) });
      }, 3000);
    },
  });
}

// ─── Battery Report ───────────────────────────────────────────────────────────

/** Polls battery status report every 5 minutes; flags devices below threshold not charging */
export function useBatteryReport(storeId: string, enabled = true) {
  return useQuery<BatteryReport>({
    queryKey: kioskKeys.batteryReport(storeId),
    queryFn:  () => getBatteryReport(storeId),
    enabled:  !!storeId && enabled,
    staleTime: 1000 * 60 * 5,
    refetchInterval: 1000 * 60 * 5,
  });
}

/**
 * Manda por WhatsApp las alertas de batería. El backend sólo envía si hay
 * alertas, así que el resultado distingue "no había nada" de "falló el envío".
 */
export function useNotifyBatteryAlerts(storeId: string) {
  return useMutation({
    mutationFn: (phoneNumber: string) => notifyBatteryAlerts(storeId, phoneNumber),
    onSuccess: (result) => {
      if (result.sent) {
        toast.success(`WhatsApp enviado con ${result.alertCount} alerta${result.alertCount === 1 ? '' : 's'}`);
      } else if (result.alertCount > 0) {
        toast.error('No se pudo enviar el WhatsApp. Revisa el número e intenta de nuevo.');
      } else {
        toast('No hay tablets con batería baja: no se envió nada.');
      }
    },
    onError: (err) => toast.error(apiErrorMessage(err, 'Error al enviar la notificación')),
  });
}

// ─── Screenshot ───────────────────────────────────────────────────────────────

/**
 * Última captura guardada de una tablet. Con `pollMs` se vuelve a pedir cada
 * tanto: es como se espera la captura nueva después de mandar la orden.
 */
export function useKioskScreenshot(storeId: string, identifier: string | null, pollMs: number | false = false) {
  return useQuery<KioskScreenshot>({
    queryKey: kioskKeys.screenshot(storeId, identifier ?? ''),
    queryFn:  () => getKioskScreenshot(storeId, identifier as string),
    enabled:  !!storeId && !!identifier,
    staleTime: 1000 * 60, // el link es firmado y vence: no se guarda mucho rato
    refetchInterval: pollMs,
    retry: false,
  });
}

// ─── Alias (Store.kioskTag) ───────────────────────────────────────────────────

/** Guarda el alias de las tablets; con `null` o vacío lo quita. */
export function useSaveKioskAlias(storeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (alias: string | null) =>
      alias ? setKioskAlias(storeId, alias) : clearKioskTag(storeId),
    onSuccess: (_data, alias) => {
      qc.invalidateQueries({ queryKey: ['kiosk', storeId] });
      qc.invalidateQueries({ queryKey: ['store', storeId] });
      toast.success(alias ? 'Alias guardado' : 'Alias quitado');
    },
    onError: (err) => toast.error(apiErrorMessage(err, 'No se pudo guardar el alias')),
  });
}

// ─── Configurations ───────────────────────────────────────────────────────────

export function useKioskConfigurations(storeId: string) {
  return useQuery<KioskConfiguration[]>({
    queryKey: kioskKeys.configurations(storeId),
    queryFn:  () => getKioskConfigurations(storeId),
    enabled:  !!storeId,
    staleTime: 1000 * 60 * 10,
  });
}

export function usePatchKioskConfiguration(storeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: { name?: string; filesetid?: number } }) =>
      patchKioskConfiguration(storeId, id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: kioskKeys.configurations(storeId) });
    },
  });
}

// ─── File Sets ────────────────────────────────────────────────────────────────

export function useKioskFileSets(storeId: string) {
  return useQuery<KioskFileset[]>({
    queryKey: kioskKeys.filesets(storeId),
    queryFn:  () => getKioskFileSets(storeId),
    enabled:  !!storeId,
    staleTime: 1000 * 60 * 10,
  });
}
