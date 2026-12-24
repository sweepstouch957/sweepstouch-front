import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { sweepstakesClient } from '@/services/sweepstakes.service';
import { apiErrorMessage } from '@/utils/api-error';
import { downloadCsv } from '@/utils/downloadCsv';
import { formatDateTime, phoneValidLabel, SMS_STATUS_LABEL } from './cashier-helpers';

interface ExportArgs {
  cashierId: string;
  cashierName?: string | null;
  startDate: string;
  endDate: string;
  storeId?: string;
}

/** Lo que usa el CSV de cada participación que devuelve /participants/by-promotor. */
interface ExportedParticipant {
  customer?: { phoneNumber?: string };
  customerPhone?: string;
  isNewUser?: boolean;
  method?: string;
  isPhoneValid?: boolean | null;
  smsStatus?: string;
  registeredAt?: string;
}

export const NUMBERS_CSV_HEAD = ['Teléfono', 'Nuevo', 'Método', 'Teléfono válido', 'Estado SMS', 'Fecha'];

/** Una fila por participación, siempre con las mismas 6 columnas que el encabezado. */
export function numbersCsvRow(p: ExportedParticipant): string[] {
  const status = p.smsStatus || 'pending';
  return [
    p.customer?.phoneNumber || p.customerPhone || '',
    p.isNewUser ? 'Sí' : 'No',
    p.method ?? '',
    phoneValidLabel(p.isPhoneValid),
    SMS_STATUS_LABEL[status] ?? status,
    p.registeredAt ? formatDateTime(p.registeredAt) : '',
  ];
}

/** Descarga en CSV los números que registró una cajera en el rango. */
export function useExportCashierNumbers() {
  return useMutation({
    mutationFn: async ({ cashierId, cashierName, startDate, endDate, storeId }: ExportArgs) => {
      const res = await sweepstakesClient.getParticipantsByPromotor({
        promotorId: cashierId,
        startDate,
        endDate,
        storeId,
      });
      const participants: ExportedParticipant[] = res?.participants ?? [];
      if (participants.length) {
        const name = (cashierName || 'cajera').trim().replace(/\s+/g, '_');
        downloadCsv(`Numeros_${name}_${startDate}_${endDate}.csv`, NUMBERS_CSV_HEAD, participants.map(numbersCsvRow));
      }
      return participants.length;
    },
    onSuccess: (count) => {
      if (count) toast.success(`${count.toLocaleString('es')} números exportados`);
      else toast('Esta cajera no registró números en el rango.');
    },
    onError: (err) => toast.error(apiErrorMessage(err, 'No se pudieron exportar los números')),
  });
}
