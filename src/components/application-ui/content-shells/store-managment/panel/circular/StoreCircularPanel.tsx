'use client';

// Circular y listas de la tienda desde el panel admin: lo que el cliente ve hoy, lo que sale
// después, subir el circular, las listas de los clientes y los ajustes. Este archivo es sólo
// el armazón de las cinco pestañas: cada parte vive en su carpeta, con su propio estado, y
// los datos compartidos salen de ./hooks (React Query los deduplica).
import { Alert, Skeleton, Stack } from '@mui/material';
import dynamic from 'next/dynamic';
import { useCallback } from 'react';
import FlyerFab from './header/FlyerFab';
import PanelHeader from './header/PanelHeader';
import { sectionOf } from './header/tabs';
import { usePanelTab } from './header/use-panel-tab';
import { useUpcomingCount } from './hooks';
import { type PanelProps } from './shared';

// Cada pestaña se baja al abrirla: la de Hoy sola son 1300 líneas + herramientas de imagen.
const tabSkeleton = () => (
  <Skeleton
    variant="rounded"
    height={320}
    sx={{ borderRadius: '18px' }}
  />
);
const CatalogSection = dynamic(() => import('./catalog'), { ssr: false, loading: tabSkeleton });
const UpcomingProductsSection = dynamic(() => import('./upcoming'), {
  ssr: false,
  loading: tabSkeleton,
});
const CircularTab = dynamic(() => import('./circular-tab'), { ssr: false, loading: tabSkeleton });
const CustomersTab = dynamic(() => import('./customers'), { ssr: false, loading: tabSkeleton });
const SettingsTab = dynamic(() => import('./settings'), { ssr: false, loading: tabSkeleton });

export default function StoreCircularPanel({
  storeId,
  storeSlug,
  storeName,
  provider,
  infobipSenderId,
  address,
  circularssUrl,
  listsPhone,
  listsPhoneEnabled,
  listsEnabled,
  listsLinkUrl,
  flyerOnly,
  circularPriority,
}: PanelProps) {
  const [tab, setTab] = usePanelTab();
  const section = sectionOf(tab);
  const openUpcoming = useCallback(() => setTab('upcoming'), [setTab]);
  const openProducts = useCallback(() => setTab('products'), [setTab]);
  const openAgents = useCallback(() => setTab('agents'), [setTab]);
  const openConfig = useCallback(() => setTab('config'), [setTab]);
  // Contador de «Próximo»: misma query que la pestaña (comparten caché) pero acá sólo se
  // suscribe al número; el sondeo por minuto corre en las pestañas donde se mira.
  const upcomingCount = useUpcomingCount(
    storeSlug,
    section !== 'clientes' && section !== 'ajustes'
  );

  if (!storeSlug) {
    return (
      <Alert severity="warning">
        A esta tienda le falta su dirección web (slug): sin ella no se puede armar la lista.
      </Alert>
    );
  }

  return (
    <Stack gap={2}>
      <PanelHeader
        storeId={storeId}
        storeSlug={storeSlug}
        storeName={storeName}
        listsEnabled={listsEnabled}
        flyerOnly={flyerOnly}
        tab={tab}
        onTab={setTab}
        upcomingCount={upcomingCount}
      />

      {/* Sólo se monta la pestaña abierta: las demás no piden datos ni renderizan. */}
      {section === 'hoy' && (
        <CatalogSection
          storeSlug={storeSlug}
          onOpenAgents={openAgents}
        />
      )}
      {section === 'proximo' && (
        <UpcomingProductsSection
          storeId={storeId}
          storeSlug={storeSlug}
          storeName={storeName}
        />
      )}
      {section === 'subir' && (
        <CircularTab
          storeId={storeId}
          storeSlug={storeSlug}
          storeName={storeName}
          circularssUrl={circularssUrl}
          listsEnabled={listsEnabled}
          flyerOnly={flyerOnly}
          upcomingCount={upcomingCount}
          onOpenUpcoming={openUpcoming}
          onOpenAgents={openAgents}
          onOpenProducts={openProducts}
          onOpenConfig={openConfig}
        />
      )}
      {section === 'clientes' && (
        <CustomersTab
          view={tab}
          onView={setTab}
          storeId={storeId}
          storeSlug={storeSlug}
          storeName={storeName}
          provider={provider}
          infobipSenderId={infobipSenderId}
          address={address}
        />
      )}
      {section === 'ajustes' && (
        <SettingsTab
          view={tab}
          onView={setTab}
          storeId={storeId}
          storeSlug={storeSlug}
          storeName={storeName}
          flyerOnly={flyerOnly}
          circularssUrl={circularssUrl}
          circularPriority={circularPriority}
          listsEnabled={listsEnabled}
          listsLinkUrl={listsLinkUrl}
          listsPhone={listsPhone}
          listsPhoneEnabled={listsPhoneEnabled}
        />
      )}

      {/* Ver el flyer o el circular en todo momento (también desde el teléfono). */}
      <FlyerFab
        storeId={storeId}
        storeSlug={storeSlug}
        upcoming={section === 'proximo'}
      />
    </Stack>
  );
}
