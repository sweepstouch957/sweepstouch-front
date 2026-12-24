import { updateStoreBranding, type Store } from '@/services/store.service';
import { uploadCampaignImage } from '@/services/upload.service';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { buildBrandChanges, hasBrandChanges, type BrandFormValues } from './brand-form';

type ApiError = { message?: string; response?: { data?: { error?: string } } };

/** La URL definitiva del logo: sube el archivo pendiente; nunca deja pasar un `blob:`. */
const resolveLogoUrl = async ({ url, file }: BrandFormValues['logo']): Promise<string> => {
  if (file) {
    const uploaded = await uploadCampaignImage(file, 'store-logos');
    if (!uploaded?.url) throw new Error('La subida del logo no devolvió una URL.');
    return uploaded.url;
  }
  // Un blob: sólo vive en este navegador: guardarlo dejaba el logo roto para el cliente.
  if (url.startsWith('blob:')) throw new Error('Vuelve a elegir el logo antes de guardar.');
  return url;
};

/** Guarda marca, logo y tema: sólo lo que cambió respecto de `store`. */
export function useSaveStoreBrand(storeId: string, store: Pick<Store, 'mmsTheme' | 'brand'>) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (values: BrandFormValues): Promise<Store | null> => {
      const changes = buildBrandChanges(store, values, await resolveLogoUrl(values.logo));
      return hasBrandChanges(changes) ? updateStoreBranding(storeId, changes) : null;
    },
    onSuccess: (updated) => {
      if (updated) {
        queryClient.setQueryData<Store>(['store', storeId], (current) =>
          current ? { ...current, ...updated } : current
        );
      }
      queryClient.invalidateQueries({ queryKey: ['store', storeId] });
      toast.success('Marca guardada.');
    },
    onError: (error) => {
      const failure = error as ApiError;
      toast.error(
        failure.response?.data?.error || failure.message || 'No se pudo guardar la marca.'
      );
    },
  });
}
