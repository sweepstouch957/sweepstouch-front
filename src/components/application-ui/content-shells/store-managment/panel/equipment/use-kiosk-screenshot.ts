import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { useKioskScreenshot } from '@/hooks/fetching/kiosk/useKioskDevices';
import type { KioskScreenshot } from '@/services/kiosk.service';
import { CAPTURE_POLL_MS, CAPTURE_TIMEOUT_S, type ScreenshotState } from './kiosk-constants';

/** Estado de pantalla por tablet; lo que viene del servidor vive en la query. */
interface CaptureUi {
  /** Momento en que se pidió una captura nueva: mientras exista, se espera. */
  since?: number;
  /** El usuario cerró la captura para ver la vista simulada. */
  hidden?: boolean;
  /** Veces seguidas que la imagen no cargó; a la segunda se deja de insistir. */
  fails?: number;
}

/** El blob se pisa en cada captura: es nueva si su hora es la del pedido (±5 s de reloj). */
const isFreshCapture = (shot: KioskScreenshot | undefined, since: number) =>
  !!shot?.screenshotUrl && !!shot.capturedAt && new Date(shot.capturedAt).getTime() >= since - 5000;

/**
 * Captura de la tablet seleccionada. Al abrirla se muestra la última guardada,
 * con su fecha; una nueva sólo se pide con el botón «Captura» (`startCapture`).
 */
export function useKioskScreenshotView(storeId: string, identifier: string | null) {
  const [uiByDevice, setUiByDevice] = useState<Record<string, CaptureUi>>({});
  const ui = identifier ? uiByDevice[identifier] : undefined;
  const since = ui?.since;

  const patch = useCallback((id: string, next: CaptureUi) => {
    setUiByDevice((prev) => ({ ...prev, [id]: { ...prev[id], ...next } }));
  }, []);

  const { data, refetch } = useKioskScreenshot(
    storeId,
    identifier,
    since !== undefined ? CAPTURE_POLL_MS : false
  );

  const waiting = since !== undefined && !isFreshCapture(data, since);

  // Fin de la espera: llegó la captura nueva, o se agotó el tiempo (tablet apagada
  // o sin red) y se muestra la última que haya, con su fecha.
  useEffect(() => {
    if (!identifier || since === undefined) return undefined;
    if (!waiting) {
      patch(identifier, { since: undefined });
      return undefined;
    }
    const left = since + CAPTURE_TIMEOUT_S * 1000 - Date.now();
    const timer = setTimeout(async () => {
      const last = await refetch();
      patch(identifier, { since: undefined });
      if (!isFreshCapture(last.data, since)) {
        toast.error('La tablet no mandó captura nueva: se muestra la última que hay');
      }
    }, Math.max(left, 0));
    return () => clearTimeout(timer);
  }, [identifier, since, waiting, patch, refetch]);

  const screenshot = useMemo<ScreenshotState>(() => {
    if (waiting) return { status: 'capturing' };
    const url = data?.screenshotUrl;
    // Link fresco que igual no carga = no hay captura: no insistir.
    if (!url || ui?.hidden || (ui?.fails ?? 0) > 1) return { status: 'idle' };
    return { status: 'ready', url, capturedAt: data?.capturedAt };
  }, [waiting, data, ui?.hidden, ui?.fails]);

  /** Empieza a esperar la captura pedida en `startedAt`. */
  const startCapture = useCallback(
    (id: string, startedAt: number) => patch(id, { since: startedAt, hidden: false, fails: 0 }),
    [patch]
  );

  const hide = useCallback(() => {
    if (identifier) patch(identifier, { hidden: true });
  }, [identifier, patch]);

  /** El link de la captura es firmado y vence (~35 min): se pide uno fresco, una vez. */
  const onImgError = useCallback(() => {
    if (!identifier) return;
    const fails = (ui?.fails ?? 0) + 1;
    patch(identifier, { fails });
    if (fails <= 1) refetch();
  }, [identifier, ui?.fails, patch, refetch]);

  return { screenshot, startCapture, hide, onImgError };
}
