'use client';

import {
  audienceExperimentService,
  type SaveAudienceExperimentDto,
} from '@/services/audienceExperiment.service';
import { apiErrorMessage } from '@/utils/api-error';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { num } from './refill-model';

const KEY = ['audience-experiment'];

/** Los ajustes y el plan de hoy (sólo lectura: no repone nada). */
export function useAudienceRefill() {
  return useQuery({
    queryKey: KEY,
    queryFn: audienceExperimentService.get,
    staleTime: 60_000,
  });
}

export function useSaveRefillSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: SaveAudienceExperimentDto) => audienceExperimentService.save(dto),
    onSuccess: () => {
      toast.success('Ajustes guardados');
      void qc.invalidateQueries({ queryKey: KEY });
    },
    onError: (e) =>
      toast.error(apiErrorMessage(e, 'No se pudieron guardar los ajustes. Inténtalo de nuevo.')),
  });
}

/** Repone ahora lo que toca hoy: agrega clientes a las tiendas. Una vez por día. */
export function useRunRefill() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: audienceExperimentService.run,
    onSuccess: (result) => {
      const added = result.stores.reduce((total, store) => total + store.addedToday, 0);
      toast.success(
        added ? `Listo: se repusieron ${num(added)} clientes` : 'Hoy no había nada que reponer'
      );
      void qc.invalidateQueries({ queryKey: KEY });
    },
    onError: (e) => toast.error(apiErrorMessage(e, 'No se pudo reponer. Inténtalo de nuevo.')),
  });
}

/** Le quita a una tienda los clientes que se le repusieron en un mes. */
export function useUndoRefill() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ storeId, period }: { storeId: string; period?: string }) =>
      audienceExperimentService.undo(storeId, period),
    onSuccess: (undone) => {
      toast.success(`Se quitaron ${num(undone)} clientes repuestos`);
      void qc.invalidateQueries({ queryKey: KEY });
    },
    onError: (e) => toast.error(apiErrorMessage(e, 'No se pudieron quitar. Inténtalo de nuevo.')),
  });
}
