'use client';

import type { RangePickerValue } from '@/components/base/range-picker-field';
import { downloadCsv } from '@/components/application-ui/content-shells/store-managment/panel/sweepstakes/constants';
import {
  NSA_ROLE_LABEL,
  sweepstakesClient,
  type ExportedParticipant,
} from '@/services/sweepstakes.service';
import { useMutation } from '@tanstack/react-query';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

/** El archivo de participantes. La columna Rol sólo sale en los sorteos de feria (NSA). */
export function participantsCsv(rows: ExportedParticipant[], withRole: boolean) {
  const headers = [
    '#',
    'Teléfono',
    'Método',
    'Tipo',
    ...(withRole ? ['Rol'] : []),
    'Cupón',
    'Fecha',
  ];
  const lines = rows.map((r, i) =>
    [
      i + 1,
      r.phone,
      r.method,
      r.isNewUser ? 'Nuevo' : 'Existente',
      ...(withRole ? [r.nsaRole ? NSA_ROLE_LABEL[r.nsaRole] : 'Sin responder'] : []),
      r.coupon ?? 'N/A',
      r.registeredAt ? format(new Date(r.registeredAt), 'dd/MM/yyyy HH:mm') : '',
    ].join(',')
  );
  return [headers.join(','), ...lines].join('\n');
}

export function useParticipantsExport(sweepstakeId: string, { startYmd, endYmd }: RangePickerValue) {
  return useMutation({
    mutationFn: () =>
      sweepstakesClient.exportParticipants({ sweepstakeId, startDate: startYmd, endDate: endYmd }),
    onSuccess: ({ rows, isNsa }) =>
      downloadCsv(
        participantsCsv(rows, Boolean(isNsa)),
        `participantes_${sweepstakeId}_${startYmd}.csv`
      ),
    onError: () => toast.error('No se pudo descargar la lista. Vuelve a intentarlo.'),
  });
}
