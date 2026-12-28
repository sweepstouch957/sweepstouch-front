'use client';

/**
 * «Guardar ajustes»: un botón para toda la pestaña que manda sólo los grupos que cambiaron.
 * Cada grupo sigue guardándose con su hook de siempre (y su aviso), así que la lógica de
 * cada uno no cambia: acá sólo se juntan.
 */
import { useCallback } from 'react';
import type { SettingsGroup, SettingsValues } from './settings';
import { useSaveCircularSource } from './use-circular-source';
import { useFlyerOnly } from './use-flyer-only';
import { useSaveListsPhone, useSaveListsSettings } from './use-lists-settings';

export function useSaveSettings(storeId: string, storeSlug: string) {
  const source = useFlyerOnly(storeId, storeSlug);
  const lists = useSaveListsSettings(storeId);
  const circular = useSaveCircularSource(storeId);
  const phone = useSaveListsPhone(storeId);

  const saveSource = source.mutateAsync;
  const saveLists = lists.mutateAsync;
  const saveCircular = circular.mutateAsync;
  const savePhone = phone.mutateAsync;

  /** Guarda los grupos pedidos y devuelve los que sí se guardaron (el resto ya avisó su error). */
  const save = useCallback(
    async (v: SettingsValues, groups: SettingsGroup[]) => {
      const run: Record<SettingsGroup, () => Promise<unknown>> = {
        source: () => saveSource(v.flyerOnly),
        lists: () => saveLists({ listsEnabled: v.listsEnabled, listsLinkUrl: v.listsLinkUrl }),
        circular: () => saveCircular({ circularssUrl: v.circularssUrl, panelFirst: v.panelFirst }),
        phone: () =>
          savePhone({ listsPhone: v.listsPhone, listsPhoneEnabled: v.listsPhoneEnabled }),
      };
      const results = await Promise.allSettled(groups.map((g) => run[g]()));
      return groups.filter((_, i) => results[i].status === 'fulfilled');
    },
    [saveSource, saveLists, saveCircular, savePhone]
  );

  return {
    save,
    isPending: source.isPending || lists.isPending || circular.isPending || phone.isPending,
  };
}
