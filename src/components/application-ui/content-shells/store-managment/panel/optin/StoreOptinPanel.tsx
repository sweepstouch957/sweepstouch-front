'use client';

import type { Store } from '@/services/store.service';
import { Stack } from '@mui/material';
import CampaignHoldCard from './CampaignHoldCard';
import OptinConfirmationCard from './OptinConfirmationCard';
import OptinResults from './OptinResults';

interface Props {
  storeId: string;
  /** Opcional sólo hasta que el router la pase: sin tienda se ven los resultados y nada más. */
  store?: Store;
}

/**
 * Sección Captación del panel de tienda (diseño Store Info 3.0): qué pasa
 * cuando un cliente nuevo se registra, y cuánto cuesta.
 */
export default function StoreOptinPanel({ storeId, store }: Props) {
  return (
    <Stack gap={2}>
      {store && <OptinConfirmationCard store={store} />}
      {store && <CampaignHoldCard store={store} />}
      <OptinResults
        storeId={storeId}
        mode={store?.optinConfirmation || 'mms'}
      />
    </Stack>
  );
}
