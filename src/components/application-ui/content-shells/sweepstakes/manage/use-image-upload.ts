'use client';

import { uploadCampaignImage } from '@/services/upload.service';
import { useState } from 'react';
import toast from 'react-hot-toast';

/** Los formatos que cualquier teléfono puede mostrar. */
const ACCEPTED = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

/** Sube una imagen y entrega su dirección. */
export function useImageUpload(folder: string, onUploaded: (url: string) => void) {
  const [uploading, setUploading] = useState(false);

  const upload = async (file: File) => {
    if (uploading) return;
    if (!ACCEPTED.includes(file.type)) {
      toast.error('Esa imagen no sirve. Usa una JPG o PNG.');
      return;
    }
    setUploading(true);
    try {
      const { url } = await uploadCampaignImage(file, folder);
      onUploaded(url);
    } catch {
      toast.error('No se pudo subir la imagen. Inténtalo de nuevo.');
    } finally {
      setUploading(false);
    }
  };

  return { uploading, upload };
}
