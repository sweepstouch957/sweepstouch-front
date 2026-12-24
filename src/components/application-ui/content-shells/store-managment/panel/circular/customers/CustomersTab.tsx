'use client';

/**
 * Pestaña Clientes: las listas de los clientes y, plegadas, las compras («Ver compras») y la
 * prueba de mensaje («Enviarme una prueba»). Lo que está abierto viaja en la URL (`view`).
 */
import { Skeleton, Stack } from '@mui/material';
import dynamic from 'next/dynamic';
import type { PanelTab } from '../header/tabs';
import ListsSection from '../lists';
import type { PanelProps } from '../shared';

const loading = () => (
  <Skeleton
    variant="rounded"
    height={240}
    sx={{ borderRadius: '18px' }}
  />
);
const PurchasesSection = dynamic(() => import('../purchases'), { ssr: false, loading });
const MessagesSection = dynamic(() => import('../messages'), { ssr: false, loading });

type Props = Pick<
  PanelProps,
  'storeId' | 'storeSlug' | 'storeName' | 'provider' | 'infobipSenderId' | 'address'
> & {
  /** Vista abierta: `lists` (sólo las listas), `purchases` o `messages`. */
  view: PanelTab;
  onView: (view: PanelTab) => void;
};

export default function CustomersTab({
  view,
  onView,
  storeId,
  storeSlug,
  storeName,
  provider,
  infobipSenderId,
  address,
}: Props) {
  const toggle = (next: PanelTab) => onView(view === next ? 'lists' : next);
  return (
    <Stack gap={2}>
      <ListsSection
        storeSlug={storeSlug}
        purchasesOpen={view === 'purchases'}
        onTogglePurchases={() => toggle('purchases')}
        testOpen={view === 'messages'}
        onToggleTest={() => toggle('messages')}
      />
      {view === 'purchases' && <PurchasesSection storeSlug={storeSlug} />}
      {view === 'messages' && (
        <MessagesSection
          storeId={storeId}
          storeSlug={storeSlug}
          storeName={storeName}
          provider={provider}
          infobipSenderId={infobipSenderId}
          address={address}
        />
      )}
    </Stack>
  );
}
