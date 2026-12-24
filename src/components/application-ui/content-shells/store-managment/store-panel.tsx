'use client';

import { useKioskDevices } from '@/hooks/fetching/kiosk/useKioskDevices';
import { DEFAULT_INFOBIP_SENDER } from '@/services/store.service';
import { Box, Theme, ThemeProvider, useMediaQuery } from '@mui/material';
import dynamic from 'next/dynamic';
import { useScreenHelp } from '@/slices/screen-help';
import { useStoreManagementStore } from '@/slices/store_managment';
import { useEffect, useRef, useState } from 'react';
import { InactiveStoreDialog } from './InactiveStoreDialog';
import { guideText, SECTION_GUIDES } from './section-guides';
import { SectionGuideDialog } from './SectionGuideDialog';
import { SECTION_ALIASES } from './sections';
import { StoreSidebar } from './store-sidebar';
import { StoreContentRouter } from './StoreContentRouter';
import { StoreManagementHeader } from './StoreManagementHeader';
import { UnsavedChangesDialog } from './UnsavedChangesDialog';
import { useStoreManagementPage } from './use-store-management-page';

/**
 * El tema global escribe todo `caption` EN MAYÚSCULAS; con frases enteras de ayuda
 * eso se lee como gritos. Dentro del panel de tienda van en minúsculas; las
 * etiquetas que sí quieren versalitas lo piden ellas mismas.
 */
const calmCaptions = (theme: Theme): Theme => ({
  ...theme,
  typography: {
    ...theme.typography,
    caption: { ...theme.typography.caption, textTransform: 'none' },
  },
});

// Diálogo de campaña rápida: se baja la primera vez que se abre.
const QuickCampaignDialog = dynamic(() => import('./panel/campaigns/QuickCampaignDialog'), {
  ssr: false,
});

/** Secciones que son un formulario con su botón de guardar: ahí el bot flotante no sale. */
const FORM_SECTIONS = ['general-info', 'brand'];

const StoreManagementPage = () => {
  const lgUp = useMediaQuery((theme: Theme) => theme.breakpoints.up('lg'));
  // Menú angosto: sólo queda el logo, así que el nombre pasa a la barra.
  const menuCollapsed = useStoreManagementStore((s) => s.collapsed);
  const pageRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  // El panel ocupa justo lo que queda de pantalla: el menú y la barra se quedan
  // quietos y sólo se desplaza el contenido (antes, al bajar, el menú se perdía).
  const [top, setTop] = useState(0);
  useEffect(() => {
    const measure = () => {
      const el = pageRef.current;
      if (el) setTop(Math.round(el.getBoundingClientRect().top + window.scrollY));
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);
  // Montado desde la primera apertura: al cerrar y reabrir conserva lo que tenía.
  const quickMounted = useRef(false);

  const page = useStoreManagementPage();
  const { store, storeId, tag, action, section } = page;
  if (page.quickOpen) quickMounted.current = true;
  // Cada sección empieza arriba, no donde quedó el scroll de la anterior.
  useEffect(() => {
    scrollRef.current?.scrollTo?.(0, 0);
  }, [tag, action]);
  // Mismo query que la pestaña de equipos: el número son las tablets reales de
  // Kiosk Manager, no la lista manual store.equipment (casi siempre vacía → "0").
  const { data: kioskDevices } = useKioskDevices(store?.id || '');

  // Sweepstouch Bot sabe en qué sección está la persona y lee su guía: así
  // puede explicar esta pantalla, no el panel en general.
  const setScreen = useScreenHelp((s) => s.setScreen);
  const storeName = store?.name;
  const sectionId = section?.id;
  const sectionLabel = section?.label;
  const isCreating = page.isCreating;
  useEffect(() => {
    if (!sectionId || !sectionLabel) return undefined;
    setScreen({
      name: `${storeName || 'Tienda'} › ${sectionLabel}`,
      guide: guideText(sectionId),
      editing: isCreating || FORM_SECTIONS.includes(sectionId),
    });
    return () => setScreen(null);
  }, [setScreen, storeName, sectionId, sectionLabel, isCreating]);

  return (
    <ThemeProvider theme={calmCaptions}>
      <Box
        display="flex"
        flex={1}
        position="relative"
        zIndex={2}
        ref={pageRef}
        // maxHeight y no height: el panel es un hijo flexible y `flex` le gana a `height`.
        sx={{ overflow: 'hidden', maxHeight: top ? `calc(100dvh - ${top}px)` : undefined }}
      >
        <StoreSidebar
          parentContainer={pageRef.current}
          activeSection={section?.id ?? tag}
          onLeaveSection={page.goToSection}
          storeName={store?.name || ''}
          image={store?.image || ''}
          active={store?.active}
          customers={store?.customerCount}
          sender={store ? store.infobipSenderId || DEFAULT_INFOBIP_SENDER : undefined}
          counts={{
            customers: store?.customerCount,
            equipment: kioskDevices?.length || store?.equipment?.length || undefined,
          }}
        />

        <Box
          flex={1}
          minWidth={0}
          position="relative"
          zIndex={5}
          overflow="hidden"
          display="flex"
          flexDirection="column"
        >
          <StoreManagementHeader
            storeName={lgUp && !menuCollapsed ? undefined : store?.name}
            isCreating={page.isCreating}
            onOpenMenu={lgUp ? undefined : page.toggleSidebar}
            onBack={page.goToStores}
            onViewCampaigns={page.goToCampaigns}
            onOpenGuide={section && SECTION_GUIDES[section.id] ? page.openGuide : undefined}
            onOpenKiosk={page.openKiosk}
            onOpenMerchant={page.openMerchant}
            merchantBlocked={page.merchantBlocked}
          />

          <Box
            ref={scrollRef}
            sx={{ flex: 1, minHeight: 0, overflowY: 'auto' }}
          >
          <StoreContentRouter
            section={section}
            canAccess={page.canAccess}
            action={action}
            tab={SECTION_ALIASES[tag]?.tab}
            createBlocked={page.createBlocked}
            storeId={storeId}
            store={store}
            isLoading={page.isLoading}
            error={page.error}
            onRetry={page.retry}
            onGoToSection={page.goToSection}
            onCampaignCreated={page.afterCampaignCreated}
            campaignActions={{
              create: page.createCampaign,
              createRcs: page.createRcs,
              quick: page.openQuick,
              mmsGenerator: page.openMmsGenerator,
            }}
          />

          </Box>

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
    </ThemeProvider>
  );
};

export default StoreManagementPage;
