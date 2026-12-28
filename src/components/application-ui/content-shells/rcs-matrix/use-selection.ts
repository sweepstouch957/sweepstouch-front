'use client';

import { useCallback, useState } from 'react';

/** Las personas marcadas con la casilla, para enviarles o atenderlas juntas. */
export function useSelection() {
  const [checked, setChecked] = useState<Set<string>>(new Set());

  const toggle = useCallback((key: string) => {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);

  /** Marca todo el grupo; si ya estaba marcado entero, lo desmarca. */
  const toggleMany = useCallback((keys: string[]) => {
    setChecked((prev) => {
      const next = new Set(prev);
      const allIn = keys.every((k) => next.has(k));
      for (const k of keys) {
        if (allIn) next.delete(k);
        else next.add(k);
      }
      return next;
    });
  }, []);

  const remove = useCallback((keys: string[]) => {
    setChecked((prev) => {
      const next = new Set(prev);
      for (const k of keys) next.delete(k);
      return next;
    });
  }, []);

  const clear = useCallback(() => setChecked(new Set()), []);

  return { checked, toggle, toggleMany, remove, clear };
}
