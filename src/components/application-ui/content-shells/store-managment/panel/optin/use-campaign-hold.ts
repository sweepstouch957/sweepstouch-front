import { useConfirm } from '@/components/base/confirm';
import {
  getCampaignHold,
  updateStorePatch,
  type CampaignHold,
  type Store,
} from '@/services/store.service';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { num, nyToday, toLocalYmd } from '../sweepstakes/constants';

const longDate = (ymd: string) =>
  new Date(`${ymd}T00:00:00`).toLocaleDateString('es', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

const EMPTY_HOLD: CampaignHold = { active: false, since: null, releasedSweepstakes: [] };

/**
 * Pausa de campañas a los nuevos registros. Con la pausa prendida, los números
 * que se registren en cualquier sorteo de la tienda desde la fecha elegida NO
 * reciben sus campañas (ni cuentan en su audiencia/costo). Se habilitan por
 * sorteo, o todos juntos apagando la pausa. No toca nada del cliente: se filtra
 * al armar la lista de envío.
 */
export function useCampaignHold(store: Store) {
  const qc = useQueryClient();
  const confirm = useConfirm();
  const storeId = (store._id || store.id) as string;
  const key = ['campaign-hold', storeId];
  const { data, isLoading } = useQuery({ queryKey: key, queryFn: () => getCampaignHold(storeId) });
  const hold: CampaignHold = data?.hold ?? store.campaignHold ?? EMPTY_HOLD;
  const released = hold.releasedSweepstakes || [];
  // Borrador de la fecha mientras la pausa está apagada. Prendida, manda la guardada.
  const [draftSince, setDraftSince] = useState(() =>
    hold.since ? toLocalYmd(hold.since) : nyToday()
  );
  const since = hold.active && hold.since ? toLocalYmd(hold.since) : draftSince;

  const save = useMutation({
    mutationFn: (next: CampaignHold) => updateStorePatch(storeId, { campaignHold: next }),
    // Se espera el refetch: sin esto el estado volvía un instante al valor viejo.
    onSuccess: () => {
      toast.success('Guardado');
      return Promise.all([
        qc.invalidateQueries({ queryKey: key }),
        qc.invalidateQueries({ queryKey: ['store', storeId] }),
      ]);
    },
    onError: (e: any) => toast.error(e?.response?.data?.error || 'No se pudo guardar'),
  });

  // La fecha queda guardada de la vez anterior: se confirma para no pausar por
  // accidente a todos los registrados desde una fecha vieja.
  const turnOn = () =>
    void confirm({
      title: '¿Pausar campañas a los nuevos registros?',
      details: [
        ['Tienda', store.name],
        ['Registrados desde', longDate(since)],
      ],
      confirmLabel: 'Pausar',
    }).then(
      (ok) =>
        ok &&
        save.mutate({
          active: true,
          since: new Date(`${since}T00:00:00`).toISOString(),
          releasedSweepstakes: released,
        })
    );

  const turnOff = () =>
    void confirm({
      title: '¿Habilitar todos los números?',
      details: [
        ['Tienda', store.name],
        ['Vuelven a recibir campañas', `${num(data?.held ?? 0)} números`],
      ],
      confirmLabel: 'Habilitar todos',
    }).then((ok) => ok && save.mutate({ ...hold, active: false }));

  const release = (id: string, name: string, count: number) =>
    void confirm({
      title: '¿Habilitar este sorteo?',
      details: [
        ['Sorteo', name],
        ['Vuelven a recibir campañas', `${num(count)} números`],
      ],
      confirmLabel: 'Habilitar',
    }).then(
      (ok) => ok && save.mutate({ ...hold, releasedSweepstakes: [...new Set([...released, id])] })
    );

  const pauseAgain = (id: string) =>
    save.mutate({ ...hold, releasedSweepstakes: released.filter((x) => x !== id) });

  return {
    active: hold.active,
    since,
    setSince: setDraftSince,
    /** Números retenidos ahora mismo; `undefined` mientras carga. */
    held: data?.held,
    sweepstakes: data?.sweepstakes ?? [],
    isLoading,
    isSaving: save.isPending,
    turnOn,
    turnOff,
    release,
    pauseAgain,
  };
}
