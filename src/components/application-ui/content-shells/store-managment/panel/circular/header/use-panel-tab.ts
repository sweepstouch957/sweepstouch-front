'use client';

import { useSearchParams } from 'next/navigation';
import { useCallback } from 'react';
import { isPanelTab, type PanelTab } from './tabs';

const DEFAULT_TAB: PanelTab = 'products';

/**
 * La pestaña abierta vive en la URL (?tab=): soporte puede pasar el link exacto y recargar no
 * devuelve a Productos. Se escribe con history.replaceState, que Next sincroniza con
 * useSearchParams sin volver a pedir la página al servidor.
 */
export function usePanelTab(): [PanelTab, (tab: PanelTab) => void] {
  const raw = useSearchParams().get('tab');
  const setTab = useCallback((next: PanelTab) => {
    const q = new URLSearchParams(window.location.search);
    if (next === DEFAULT_TAB) q.delete('tab');
    else q.set('tab', next);
    window.history.replaceState(null, '', `${window.location.pathname}?${q}`);
  }, []);
  return [isPanelTab(raw) ? raw : DEFAULT_TAB, setTab];
}
