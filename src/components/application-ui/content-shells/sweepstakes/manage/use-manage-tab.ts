'use client';

import { useSearchParams } from 'next/navigation';
import { useCallback } from 'react';
import { DEFAULT_TAB, parseTab, type ManageTab } from './manage-model';

/**
 * La pestaña vive en la URL (?tab=): se puede pasar el enlace exacto y recargar no la pierde.
 * Next sincroniza history.replaceState con useSearchParams sin volver a pedir la página.
 */
export function useManageTab(): [ManageTab, (tab: ManageTab) => void] {
  const tab = parseTab(useSearchParams().get('tab'));
  const setTab = useCallback((next: ManageTab) => {
    const query = new URLSearchParams(window.location.search);
    if (next === DEFAULT_TAB) query.delete('tab');
    else query.set('tab', next);
    const search = query.toString();
    window.history.replaceState(null, '', window.location.pathname + (search && `?${search}`));
  }, []);
  return [tab, setTab];
}
