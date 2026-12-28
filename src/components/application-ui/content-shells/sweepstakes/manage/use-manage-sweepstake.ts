'use client';

import {
  sweepstakesClient,
  type ChecklistStepKey,
  type ConfirmationRcs,
} from '@/services/sweepstakes.service';
import { useMutation, useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import type { SweepstakePayload } from '../form/form-model';

/** Lo que cambia de un paso. El servidor guarda sólo lo que llega. */
export interface StepPatch {
  done?: boolean;
  notes?: string;
  confirmationLink?: string;
  mediaUrl?: string;
  imageYear?: string;
}

/** El sorteo, el avance de sus pasos y todo lo que se puede guardar desde esta pantalla. */
export function useManageSweepstake(id: string) {
  const sweepstake = useQuery({
    queryKey: ['sweepstake', id],
    queryFn: () => sweepstakesClient.getSweepstakeById(id),
    staleTime: 1000 * 60 * 2,
  });

  const progress = useQuery({
    queryKey: ['sweepstake-progress', id],
    queryFn: () => sweepstakesClient.getChecklistProgress(id),
    staleTime: 15_000,
  });

  const saveData = useMutation({
    mutationFn: (values: SweepstakePayload) =>
      // El servidor guarda `prize`; el formulario habla de `prizeIds`.
      sweepstakesClient.updateSweepstake(id, { ...values, prize: values.prizeIds }),
    onSuccess: async () => {
      toast.success('Datos del sorteo guardados');
      await sweepstake.refetch();
    },
    onError: () => toast.error('No se pudieron guardar los datos. Inténtalo de nuevo.'),
  });

  const saveStep = useMutation({
    mutationFn: ({ step, body }: { step: ChecklistStepKey; body: StepPatch }) =>
      sweepstakesClient.patchChecklistStep(id, step, body),
    onSuccess: async () => {
      toast.success('Paso guardado');
      await Promise.all([sweepstake.refetch(), progress.refetch()]);
    },
    onError: () => toast.error('No se pudo guardar el paso. Inténtalo de nuevo.'),
  });

  const saveMessage = useMutation({
    mutationFn: (confirmationRcs: ConfirmationRcs) =>
      sweepstakesClient.updateSweepstake(id, { confirmationRcs }),
    onSuccess: async () => {
      toast.success('Mensaje de confirmación guardado');
      await sweepstake.refetch();
    },
    onError: () => toast.error('No se pudo guardar el mensaje. Inténtalo de nuevo.'),
  });

  return { sweepstake, progress, saveData, saveStep, saveMessage };
}
