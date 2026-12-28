import { sweepstakesClient, type EventStoreRow } from '@/services/sweepstakes.service';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { participantsCsv } from './participants-csv';

function saveFile(content: string, name: string) {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8;' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

/** Descarga la lista de números de un evento y dice cuál se está preparando. */
export function useParticipantsDownload() {
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const download = async (row: EventStoreRow) => {
    setDownloadingId(row.store._id);
    try {
      const result = await sweepstakesClient.exportParticipants({
        storeId: row.store._id,
        sweepstakeId: row.sweepstake?._id,
      });
      saveFile(
        participantsCsv(result.rows, Boolean(result.isNsa)),
        `${row.store.slug}-numeros.csv`
      );
    } catch {
      toast.error('No se pudo descargar la lista. Inténtalo de nuevo.');
    } finally {
      setDownloadingId(null);
    }
  };

  return { downloadingId, download };
}
