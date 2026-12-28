'use client';

import { circularService } from '@/services/circular';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { sortFilesByName } from '../circular-pdf/utils';
import { useRefreshStoreData } from '../hooks';

/**
 * Llegaron páginas después (o alguna falló al subir): se agregan al final del circular, una
 * por request (el proxy corta a 52 MB), ordenadas por nombre (1, 2, 3…).
 */
export function useAppendPages(storeSlug: string) {
  const refreshAll = useRefreshStoreData(storeSlug);
  return useMutation({
    mutationFn: async ({ circularId, files }: { circularId: string; files: File[] }) => {
      const sorted = sortFilesByName(files);
      for (let i = 0; i < sorted.length; i += 1) {
        const f = sorted[i];
        try {
          await circularService.attachPages(circularId, [f], { append: true });
        } catch (e: any) {
          // Las anteriores YA quedaron en el circular: se dice cuáles faltan para no duplicarlas.
          const why = e?.response?.data?.error;
          throw new Error(
            sorted.length === 1
              ? why || 'No se pudo agregar la página'
              : `Se agregaron ${i} de ${sorted.length} páginas y falló «${f.name}»${
                  why ? ` (${why})` : ''
                }. Sube sólo las que faltan.`
          );
        }
      }
      return sorted.length;
    },
    onSuccess: (n) =>
      toast.success(
        `${n} página${n === 1 ? '' : 's'} agregada${
          n === 1 ? '' : 's'
        }. Vuelve a extraer para leerlas.`
      ),
    onError: (e: Error) => toast.error(e.message, { duration: 9000 }),
    // También si falla a medias: las páginas que sí subieron tienen que verse.
    onSettled: refreshAll,
  });
}
