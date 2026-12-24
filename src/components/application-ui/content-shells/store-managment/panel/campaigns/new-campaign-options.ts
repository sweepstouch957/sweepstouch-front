import type { CampaignActions } from '../../StoreContentRouter';

export interface NewOption {
  key: keyof CampaignActions;
  title: string;
  hint: string;
  disabled?: boolean;
}

/**
 * Qué se puede mandar, en palabras de quien lo manda y no en siglas. "Repetir la última"
 * nombra la campaña que va a copiar; sin campañas todavía, no hay nada que repetir.
 */
export function newCampaignOptions(last: { title?: string } | null | undefined): NewOption[] {
  const lastTitle = last?.title?.trim();
  return [
    {
      key: 'create',
      title: 'Texto o imagen',
      hint: 'SMS si es sólo texto, MMS si lleva el arte. Lo más usado.',
    },
    {
      key: 'createRcs',
      title: 'Tarjetas con botones',
      hint: 'RCS: carrusel de productos con botones. Quien no tenga RCS recibe un SMS.',
    },
    {
      key: 'quick',
      title: 'Repetir la última',
      hint:
        last === null
          ? 'Todavía no hay campañas para repetir.'
          : `Mismo texto e imagen de ${
              lastTitle ? `«${lastTitle}»` : 'la última campaña'
            }. Sólo cambias fechas y arte.`,
      disabled: last === null,
    },
  ];
}
