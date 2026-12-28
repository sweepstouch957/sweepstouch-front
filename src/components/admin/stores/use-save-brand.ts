import brandService, { type Brand } from '@/services/brand.service';
import { uploadCampaignImage } from '@/services/upload.service';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';

/** Lo que se guarda en `image` cuando la marca no tiene logotipo. */
export const NO_BRAND_IMAGE = 'no-image.jpg';

export type SaveBrandInput = {
  name: string;
  active: boolean;
  /** Logotipo recién elegido. Sin él, la marca conserva el que ya tenía. */
  logoFile?: File;
};

/**
 * Guarda una marca: con `brand` la edita, sin `brand` la crea. El logotipo nuevo se sube
 * antes de guardar. Al crear devuelve el id de la marca nueva.
 */
export function useSaveBrand(brand?: Brand | null) {
  const queryClient = useQueryClient();
  const brandId = brand?.id || brand?._id;

  return useMutation({
    mutationFn: async ({ name, active, logoFile }: SaveBrandInput): Promise<string | undefined> => {
      let image = brand?.image || NO_BRAND_IMAGE;
      if (logoFile) image = (await uploadCampaignImage(logoFile, 'brands')).url || image;

      if (brandId) {
        await brandService.updateBrand(brandId, { name, image, active });
        return undefined;
      }
      const created = await brandService.createBrand({ name, image, active });
      return created?.id || created?._id;
    },
    onSuccess: () => {
      // La misma llave que `useBrands`: la lista y los selectores de marca se refrescan.
      void queryClient.invalidateQueries({ queryKey: ['brands'] });
      toast.success(brandId ? 'Los cambios de la marca se guardaron' : 'La marca se creó');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.error || 'No se pudo guardar la marca. Inténtalo de nuevo.');
    },
  });
}
