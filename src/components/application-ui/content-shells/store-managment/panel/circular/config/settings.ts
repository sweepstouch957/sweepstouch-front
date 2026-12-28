/** Los ajustes de la pestaña en un solo formulario, y qué grupo guarda cada campo. Puro. */
import { digits } from '../domain/phone';

export type SettingsValues = {
  /** Store.flyerOnly: los productos salen sólo de los flyers. */
  flyerOnly: boolean;
  listsEnabled: boolean;
  /** Link que ocupa el lugar de la lista cuando la tienda no la quiere. */
  listsLinkUrl: string;
  /** En el linktree manda el PDF subido aquí (si no, el de Circularss). */
  panelFirst: boolean;
  circularssUrl: string;
  listsPhone: string;
  listsPhoneEnabled: boolean;
};

/** Cada grupo se guarda con su propia llamada (y su propio aviso). */
export type SettingsGroup = 'source' | 'lists' | 'circular' | 'phone';

export const GROUP_FIELDS: Record<SettingsGroup, ReadonlyArray<keyof SettingsValues>> = {
  source: ['flyerOnly'],
  lists: ['listsEnabled', 'listsLinkUrl'],
  circular: ['panelFirst', 'circularssUrl'],
  phone: ['listsPhone', 'listsPhoneEnabled'],
};

/** Los grupos que tienen algún campo cambiado: sólo ésos se mandan a guardar. */
export function changedGroups(
  dirty: Partial<Record<keyof SettingsValues, unknown>>
): SettingsGroup[] {
  return (Object.keys(GROUP_FIELDS) as SettingsGroup[]).filter((g) =>
    GROUP_FIELDS[g].some((f) => !!dirty[f])
  );
}

/** Como queda guardado: links sin espacios y el teléfono sólo con dígitos. */
export const savedShape = (v: SettingsValues): SettingsValues => ({
  ...v,
  listsLinkUrl: v.listsLinkUrl.trim(),
  circularssUrl: v.circularssUrl.trim(),
  listsPhone: digits(v.listsPhone),
});
