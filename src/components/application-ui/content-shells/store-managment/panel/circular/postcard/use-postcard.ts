'use client';

/** Datos del postcard: la lista guardada, la búsqueda en el catálogo, guardar y bajar el QR. */
import { circularService } from '@/services/circular';
import { postcardService, type PostcardItem } from '@/services/postcard.service';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { errMsg } from '../domain/errors';
import { circularKeys } from '../query-keys';

/** La lista guardada y las cifras del QR. */
export function usePostcard(storeSlug: string) {
  return useQuery({
    queryKey: circularKeys.postcard(storeSlug),
    queryFn: () => postcardService.get(storeSlug),
    enabled: !!storeSlug,
    staleTime: 30_000,
  });
}

/** Productos del catálogo que coinciden con lo escrito (desde 2 letras). */
export function usePostcardSearch(storeSlug: string, search: string) {
  const q = search.trim();
  return useQuery({
    queryKey: circularKeys.postcardSearch(storeSlug, q),
    queryFn: () => circularService.getCatalogAdmin(storeSlug, { page: 1, limit: 20, q }),
    enabled: q.length >= 2,
    staleTime: 60_000,
  });
}

/**
 * Guarda la lista (se reemplaza entera). Espera a que vuelva la lista del servidor antes de
 * darse por terminada: así el formulario se queda con lo guardado y deja de marcar cambios.
 */
export function useSavePostcard(storeSlug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (items: PostcardItem[]) => postcardService.save(storeSlug, items),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: circularKeys.postcard(storeSlug) });
      toast.success('Postcard guardado');
    },
    onError: (e) => toast.error(errMsg(e, 'No se pudo guardar el postcard')),
  });
}

/** Baja el PNG del QR de la tienda (uno por tienda, no cambia). */
export function useDownloadPostcardQr(storeSlug: string) {
  return useMutation({
    mutationFn: () => postcardService.qrBlob(storeSlug),
    onSuccess: (blob) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `postcard-qr-${storeSlug}.png`;
      a.click();
      URL.revokeObjectURL(url);
    },
    // Antes fallaba en silencio: el botón no hacía nada y nadie sabía por qué.
    onError: () => toast.error('No se pudo descargar el QR. Inténtalo de nuevo.'),
  });
}
