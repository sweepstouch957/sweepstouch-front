import type { Store } from '@/services/store.service';
import { uploadCampaignImage, uploadPdfToS3 } from '@/services/upload.service';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';

type ApiError = {
  message?: string;
  response?: { status?: number; data?: { error?: string; message?: string } };
};

/**
 * Sube una imagen de la tienda y devuelve su URL. No la guarda: el formulario
 * la toma y viaja con el siguiente "Guardar".
 * Carpetas propias: la foto de la tienda no se mezcla con los logos de marca.
 */
export function useUploadStoreImage(folder: 'store-images' | 'store-photos') {
  return useMutation({
    mutationFn: async (file: File): Promise<string> => {
      const { url } = await uploadCampaignImage(file, folder);
      if (!url) throw new Error('La subida no devolvió una URL.');
      return url;
    },
    onSuccess: () => {
      toast.success('Imagen lista. Guarda los cambios para aplicarla.');
    },
    onError: () => {
      toast.error('No se pudo subir la imagen.');
    },
  });
}

export type ContractItem = NonNullable<Store['contracts']>[number];

/** Sube el PDF de un contrato a S3 y devuelve la fila lista para sumar a la lista. */
export function useUploadContract() {
  return useMutation({
    mutationFn: async (file: File): Promise<ContractItem> => {
      if (file.type !== 'application/pdf') throw new Error('Solo se permiten archivos PDF.');
      const uploaded = await uploadPdfToS3(file);
      if (!uploaded.ok) throw new Error('No se pudo subir el archivo.');
      return {
        fileName: file.name,
        fileUrl: uploaded.url,
        uploadedAt: new Date().toISOString(),
        signedAt: null,
      };
    },
    onSuccess: () => {
      // Subido no es vinculado: el contrato entra a la tienda recién al guardar.
      toast.success('Contrato subido. Guarda los cambios para vincularlo a la tienda.');
    },
    onError: (error) => {
      const failure = error as ApiError;
      const detail = failure.response?.data?.message || failure.response?.data?.error;
      const status = failure.response?.status;
      toast.error(
        detail
          ? `Error ${status ? `(${status}) ` : ''}${detail}`
          : failure.message || 'No se pudo subir el contrato.'
      );
    },
  });
}
