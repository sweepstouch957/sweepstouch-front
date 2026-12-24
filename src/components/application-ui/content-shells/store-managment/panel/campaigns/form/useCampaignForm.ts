/** Hooks propios del formulario de campaña: lo que se deriva de los campos y sus consultas. */
import { useDebouncedValue } from '@/hooks/useDebounceValue';
import { customerClient } from '@/services/customerService';
import { getStoreById } from '@/services/store.service';
import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { useFormContext, useWatch, type Control } from 'react-hook-form';
import {
  campaignTypeOf,
  MMS_RATE,
  recipientPhonesOf,
  SMS_RATE,
  type RecipientOption,
} from './campaignPayload';
import { findShortenerDomains } from './shortenerLinks';
import type { CampaignFormInputs } from './types';

/** Tienda de la campaña: slug (catálogo, vista previa) y si sale por short code (Store Info). */
export function useCampaignStore(storeId?: string) {
  const { data } = useQuery({
    queryKey: ['campaign-form-store', storeId],
    queryFn: () => getStoreById(storeId as string),
    enabled: !!storeId,
    staleTime: 5 * 60_000,
  });
  const store = data as any;
  return {
    name: store?.name as string | undefined,
    address: store?.address as string | undefined,
    slug: store?.slug as string | undefined,
    shortCode: !!store?.campaignShortCode,
    /** Tienda dada de baja: no se le agendan campañas nuevas. */
    inactive: store?.active === false,
  };
}

/**
 * Tipo, audiencia real y tarifa: salen de canal, arte y destinatarios. Se observa acá (cambian
 * poco) y no el texto, que se observa en los hijos que lo pintan.
 */
export function useCampaignDerived(
  control: Control<CampaignFormInputs>,
  totalAudience: number,
  saved?: { type?: string; image?: unknown }
) {
  const [channel, image, imageRemoved, recipients, audienceMode] = useWatch({
    control,
    name: ['channel', 'image', 'imageRemoved', 'recipients', 'audienceMode'],
  });
  const isMixed = channel === 'mixed';
  const hasNewImage = !!(image as any)?.length;
  const hasImage = hasNewImage || (!!saved?.image && !imageRemoved);
  const recipientCount = recipientPhonesOf(recipients).length;
  // Con "Sólo algunos números" la audiencia es la lista, aunque todavía esté vacía:
  // mostrar la base entera ahí hacía creer que la prueba ya estaba acotada.
  const toSome = audienceMode === 'some' || !!recipients?.length;
  return {
    isMixed,
    campaignType: campaignTypeOf(isMixed, hasNewImage, saved?.type),
    recipientCount,
    audienceCount: toSome ? recipientCount : totalAudience,
    unitCost: hasImage ? MMS_RATE : SMS_RATE,
  };
}

/** Acortadores marcados como spam que hay en el texto (bloquean el envío). */
export function useShortenerDomains() {
  const { control } = useFormContext<CampaignFormInputs>();
  const content = useWatch({ control, name: 'content' });
  return useMemo(() => findShortenerDomains(content || ''), [content]);
}

/** Búsqueda de clientes de la tienda para elegir destinatarios (desde 2 letras, con espera). */
export function useRecipientSearch(storeId?: string) {
  const [input, setInput] = useState('');
  const search = useDebouncedValue(input.trim(), 300);
  const query = useQuery({
    queryKey: ['campaign-form-recip', storeId, search],
    queryFn: () => customerClient.searchCustomersByStore(storeId as string, { search, limit: 10 }),
    enabled: !!storeId && search.length >= 2,
  });
  return {
    input,
    setInput,
    options: (query.data || []) as RecipientOption[],
    loading: query.isFetching,
  };
}
