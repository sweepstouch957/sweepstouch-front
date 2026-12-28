import { updateStorePatch, type Store, type UpdateStoreBody } from '@/services/store.service';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';

type ApiError = { message?: string; response?: { data?: { error?: string; message?: string } } };

/** Lo que respondió el backend, en palabras que sirvan para corregir el dato. */
export const saveErrorMessage = (error: unknown): string => {
  const failure = (error ?? {}) as ApiError;
  const detail = failure.response?.data?.error || failure.response?.data?.message;
  if (detail && /E11000/.test(detail)) {
    return /slug/i.test(detail)
      ? 'Ese slug ya lo usa otra tienda. Elige otro.'
      : 'Ya hay otra tienda con ese mismo dato (valor duplicado).';
  }
  if (detail) return `No se pudieron guardar los cambios: ${detail}`;
  if (failure.message?.startsWith('El backend no guardó aniversaryStore')) return failure.message;
  return 'No se pudieron guardar los cambios.';
};

/** Guarda el PATCH del perfil y deja la tienda en caché ya actualizada. */
export function useSaveStoreProfile(storeId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (patch: UpdateStoreBody): Promise<Store> => updateStorePatch(storeId, patch),
    onSuccess: (updated) => {
      // La ficha lee de esta query: con la respuesta puesta no parpadea el dato viejo.
      queryClient.setQueryData<Store>(['store', storeId], (current) =>
        current ? { ...current, ...updated } : current
      );
      queryClient.invalidateQueries({ queryKey: ['store', storeId] });
      queryClient.invalidateQueries({ queryKey: ['stores'] });
      toast.success('Cambios guardados correctamente.');
    },
    onError: (error) => {
      toast.error(saveErrorMessage(error));
    },
  });
}
