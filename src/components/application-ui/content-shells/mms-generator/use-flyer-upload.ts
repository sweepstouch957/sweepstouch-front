'use client';

import { circularService } from '@/services/circular.service';
import { useState } from 'react';
import type { ExtractedFlyer } from './types';

type Schedule = 'current' | 'next';

interface Options {
  /** El identificador de la tienda elegida. Si viene vacío, se escribe a mano. */
  storeSlug: string;
  onCircularCreated: (circular: {
    _id: string;
    storeSlug: string;
    startDate: string;
    endDate: string;
    fileUrl?: string;
  }) => void;
  onExtracted: (flyer: ExtractedFlyer) => void;
  onExtractionStatusChange: (status: string) => void;
}

/** Subir el flyer de una tienda y pedirle al servidor que lea sus productos. */
export function useFlyerUpload({
  storeSlug: selectedSlug,
  onCircularCreated,
  onExtracted,
  onExtractionStatusChange,
}: Options) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [typedSlug, setTypedSlug] = useState('');
  const [schedule, setSchedule] = useState<Schedule>('current');
  const [overridePass, setOverridePass] = useState('');
  const [showOverride, setShowOverride] = useState(false);
  // El circular que creó ESTA subida: sólo sobre ése se pueden leer productos.
  const [circularId, setCircularId] = useState('');
  const [maxProducts, setMaxProducts] = useState(6);
  const [extractedCount, setExtractedCount] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [error, setError] = useState('');

  const storeSlug = selectedSlug || typedSlug;

  const pickFile = (picked?: File | null) => {
    if (!picked) return;
    setFile(picked);
    setError('');
    setPreview(picked.type.startsWith('image/') ? URL.createObjectURL(picked) : '');
  };

  const upload = async () => {
    if (!file || !storeSlug) {
      setError('Elige la tienda y el archivo del flyer.');
      return;
    }
    setIsUploading(true);
    setError('');
    try {
      const data = await circularService.upload({
        file,
        storeSlug,
        schedule,
        overridePassword: overridePass || undefined,
      });
      setCircularId(data.circular._id);
      onCircularCreated(data.circular);
      setShowOverride(false);
      setOverridePass('');
    } catch (err: any) {
      const message: string =
        err.response?.data?.error || err.message || 'No se pudo subir el flyer. Inténtalo de nuevo.';
      setError(message);
      // El servidor avisa así que ya hay un circular en esas fechas: sólo se pisa con la clave.
      if (message.toLowerCase().includes('solapado')) setShowOverride(true);
    } finally {
      setIsUploading(false);
    }
  };

  /** `limit` 0 = todos los productos; sin `limit` se usa el tope elegido. */
  const extract = async (limit?: number) => {
    if (!circularId) {
      setError('Primero sube el flyer.');
      return;
    }
    const useLimit = limit !== undefined ? limit : maxProducts;
    setIsExtracting(true);
    onExtractionStatusChange('processing');
    setError('');
    try {
      const data = await circularService.extractProducts(circularId, useLimit || undefined);
      const circular = data.circular;
      const products = circular.products || [];
      setExtractedCount(products.length);
      onExtracted({
        products,
        headline: circular.headline || '',
        validDates: data.extractedMeta?.validDates || circular.validDates || '',
        hasMore: useLimit > 0 && products.length >= useLimit,
      });
      onExtractionStatusChange('completed');
    } catch (err: any) {
      setError(
        err.response?.data?.error ||
          err.message ||
          'No se pudieron leer los productos. Inténtalo de nuevo.'
      );
      onExtractionStatusChange('failed');
    } finally {
      setIsExtracting(false);
    }
  };

  return {
    file,
    preview,
    pickFile,
    storeSlug,
    typedSlug,
    setTypedSlug: (value: string) => setTypedSlug(value.toLowerCase()),
    schedule,
    setSchedule,
    overridePass,
    setOverridePass,
    showOverride,
    circularId,
    maxProducts,
    setMaxProducts,
    extractedCount,
    isUploading,
    isExtracting,
    error,
    upload,
    extract,
  };
}
