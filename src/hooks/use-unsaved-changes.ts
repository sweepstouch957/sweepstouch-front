'use client';

import { useStoreManagementStore } from '@/slices/store_managment';
import { useEffect, useId } from 'react';

/**
 * Marca que este formulario tiene cambios sin guardar. El panel de tienda lo
 * consulta antes de cambiar de sección; el navegador, antes de cerrar o recargar.
 * Al desmontar o al quedar limpio, la marca se quita sola.
 */
export function useUnsavedChanges(isDirty: boolean) {
  const id = useId();
  const setUnsaved = useStoreManagementStore((s) => s.setUnsaved);

  useEffect(() => {
    if (!isDirty) return undefined;
    setUnsaved(id, true);
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => {
      setUnsaved(id, false);
      window.removeEventListener('beforeunload', warn);
    };
  }, [id, isDirty, setUnsaved]);
}
