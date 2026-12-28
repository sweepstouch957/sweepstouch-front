import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

/**
 * Traductor del módulo de anuncios, fijo en español.
 *
 * La app arranca en inglés (`lng: 'en'`) y el resto del panel de tienda está
 * escrito en español: sin esto los anuncios salían en inglés ("Store Ads").
 * Las claves siguen en inglés, como en todo el proyecto; el texto vive en
 * `i18n/translations/es.ts`.
 */
export function useAdsT() {
  const { i18n } = useTranslation();
  return useMemo(() => i18n.getFixedT('es'), [i18n]);
}
