'use client';

import { useKioskDevices } from '@/hooks/fetching/kiosk/useKioskDevices';
import { DEFAULT_INFOBIP_SENDER } from '@/services/store.service';
import MenuRoundedIcon from '@mui/icons-material/MenuRounded';
import { Box, Divider, Theme, useMediaQuery } from '@mui/material';
import dynamic from 'next/dynamic';
import { useScreenHelp } from '@/slices/screen-help';
import { useEffect, useRef } from 'react';
import { ButtonIcon } from 'src/components/base/styles/button-icon';
import { InactiveStoreDialog } from './InactiveStoreDialog';
import { guideText, SECTION_GUIDES } from './section-guides';
import { SectionGuideDialog } from './SectionGuideDialog';
import { CAMPAIGN_ACTION_LABELS, STORES_HREF } from './sections';
import { StoreSidebar } from './store-sidebar';
import { StoreContentRouter } from './StoreContentRouter';
import { StoreManagementHeader } from './StoreManagementHeader';
import { UnsavedChangesDialog } from './UnsavedChangesDialog';
import { useStoreManagementPage } from './use-store-management-page';

// Diálogo de campaña rápida: se baja la primera vez que se abre.
const QuickCampaignDialog = dynamic(() => import('./panel/campaigns/QuickCampaignDialog'), {
  ssr: false,
});

const StoreManagementPage = () => {
  const lgUp = useMediaQuery((theme: Theme) => theme.breakpoints.up('lg'));
  const pageRef = useRef<HTMLDivElement | null>(null);
  // Montado desde la primera apertura: al cerrar y reabrir conserva lo que tenía.
  const quickMounted = useRef(false);

  const page = useStoreManagementPage();
  const { store, storeId, tag, action, section } = page;
  if (page.quickOpen) quickMounted.current = true;
  // Mismo query que la pestaña de equipos: el número son las tablets reales de
  // Kiosk Manager, no la lista manual store.equipment (casi siempre vacía → "0").
  const { data: kioskDevices } = useKioskDevices(store?.id || '');

  // Sweepstouch Bot sabe en qué sección está la persona y lee su guía: así
  // puede explicar esta pantalla, no el panel en general.
  const setScreen = useScreenHelp((s) => s.setScreen);
  const storeName = store?.name;
  const sectionId = section?.id;
  const sectionLabel = section?.label;
  useEffect(() => {
    if (!sectionId || !sectionLabel) return undefined;
    setScreen({
      name: `${storeName || 'Tienda'} › ${sectionLabel}`,
      guide: guideText(sectionId),
    });
    return () => setScreen(null);
  }, [setScreen, storeName, sectionId, sectionLabel]);

  return (
    <Box
      display="flex"
      flex={1}
      position="relative"
      zIndex={2}
      ref={pageRef}
      overflow="hidden"
    >
      <StoreSidebar
        parentContainer={pageRef.current}
        activeSection={tag}
        onLeaveSection={page.goToSection}
        storeName={store?.name || ''}
        storeId={store?.id || ''}
        storeSlug={store?.slug}
        image={store?.image || ''}
        accessCode={store?.accessCode}
        counts={{
          customers: store?.customerCount,
          equipment: kioskDevices?.length || store?.equipment?.length || undefined,
        }}
      />

      <Box
        flex={1}
        position="relative"
        zIndex={5}
        overflow="hidden"
      >
        {!lgUp && (
          <>
            <ButtonIcon
              variant="outlined"
              color="secondary"
              aria-label="Abrir menú de navegación"
              sx={{ mx: { xs: 2, sm: 3 }, my: 2, color: 'primary.main' }}
              onClick={page.toggleSidebar}
              size="small"
            >
              <MenuRoundedIcon />
            </ButtonIcon>
            <Divider />
          </>
        )}

        <StoreManagementHeader
          storeName={store?.name}
          sectionLabel={section?.label}
          actionLabel={page.isCreating && action ? CAMPAIGN_ACTION_LABELS[action] : undefined}
          storesHref={STORES_HREF}
          showCampaignActions={tag === 'campaigns'}
          isCreating={page.isCreating}
          actionsDisabled={!store}
          onBack={page.goToStores}
          onViewCampaigns={page.goToCampaigns}
          onCreateCampaign={page.createCampaign}
          onCreateRcs={page.createRcs}
          onQuickOpen={page.openQuick}
          onOpenMmsGenerator={page.openMmsGenerator}
          onOpenGuide={section && SECTION_GUIDES[section.id] ? page.openGuide : undefined}
        />

        <StoreContentRouter
          section={section}
          canAccess={page.canAccess}
          action={action}
          createBlocked={page.createBlocked}
          storeId={storeId}
          store={store}
          isLoading={page.isLoading}
          error={page.error}
          onRetry={page.retry}
          onGoToSection={page.goToSection}
          onCampaignCreated={page.afterCampaignCreated}
        />

        <InactiveStoreDialog
          open={page.inactiveOpen}
          onClose={page.closeInactive}
        />

        <SectionGuideDialog
          open={page.guideOpen}
          sectionId={section?.id}
          sectionLabel={section?.label}
          onClose={page.closeGuide}
        />

        <UnsavedChangesDialog
          open={page.leaveOpen}
          onStay={page.stay}
          onLeave={page.confirmLeave}
        />

        {store && (page.quickOpen || quickMounted.current) && (
          <QuickCampaignDialog
            open={page.quickOpen}
            onClose={page.closeQuick}
            storeId={storeId}
            provider={store.provider || ''}
            phoneNumber={store.infobipSenderId || DEFAULT_INFOBIP_SENDER}
            shortCode={!!store.campaignShortCode}
            totalAudience={store.customerCount || 0}
            onCreated={page.closeQuick}
          />
        )}
      </Box>
    </Box>
  );
};

export default StoreManagementPage;
