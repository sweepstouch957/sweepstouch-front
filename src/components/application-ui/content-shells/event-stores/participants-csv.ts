import type { ExportedParticipant } from '@/services/sweepstakes.service';
import { format } from 'date-fns';

/** La lista de números del evento, lista para abrir en Excel. */
export function participantsCsv(rows: ExportedParticipant[], withRole: boolean): string {
  const headers = ['#', 'Teléfono', 'Método', 'Tipo', ...(withRole ? ['Rol'] : []), 'Fecha'];
  const body = rows.map((r, i) =>
    [
      i + 1,
      r.phone,
      r.method,
      r.isNewUser ? 'Nuevo' : 'Existente',
      ...(withRole ? [r.nsaRole ?? 'Sin responder'] : []),
      r.registeredAt ? format(new Date(r.registeredAt), 'dd/MM/yyyy HH:mm') : '',
    ].join(',')
  );
  return [headers.join(','), ...body].join('\n');
}
