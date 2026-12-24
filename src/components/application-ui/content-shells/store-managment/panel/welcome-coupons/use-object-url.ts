import { useEffect, useState } from 'react';

/** URL temporal para previsualizar un archivo; se libera al cambiar de archivo o desmontar. */
export function useObjectUrl(file: File | null | undefined): string {
  const [url, setUrl] = useState('');

  useEffect(() => {
    if (!file) {
      setUrl('');
      return undefined;
    }
    const next = URL.createObjectURL(file);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);

  return url;
}
