'use client';

import { DEFAULT_INFOBIP_SENDER, Store } from '@/services/store.service';
import BlockRoundedIcon from '@mui/icons-material/BlockRounded';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import SearchOffRoundedIcon from '@mui/icons-material/SearchOffRounded';
import { Box, Typography } from '@mui/material';
import dynamic from 'next/dynamic';
import type { FC } from 'react';
import { DEFAULT_SECTION, type StoreSection } from './sections';
import { ContentLoadingSkeleton, ContentNotice, PanelSkeleton } from './StoreContentStates';

// Cada panel se baja y se parsea sólo cuando se abre su pestaña. Antes se importaban los 18
// a la vez: abrir "Circular" cargaba también el builder de RCS, QR, QuickBooks, etc.
const lazy = <P extends object>(load: () => Promise<{ default: FC<P> } | FC<P>>) =>
  dynamic<P>(
    async () => {
      const m: any = await load();
      return m.default ?? m;
    },
    { ssr: false, loading: () => <PanelSkeleton /> }
  );
const StoreProfilePanel = lazy<any>(() => import('./panel/profile/StoreProfilePanel'));
const ActiveSweepstakeCard = lazy<any>(() =>
  import('../../active-sweeptake').then((m) => m.ActiveSweepstakeCard)
);
const PromoDashboard = lazy<any>(() =>
  import('../../tables/promos/panel').then((m) => m.PromoDashboard)
);
const StoreBillingPanel = lazy<any>(() =>
  import('./panel/billing/StoreBillingPanel').then((m) => m.StoreBillingPanel)
);
const CajerasPanel = lazy<any>(() => import('./panel/cajeras/cajeras-panel'));
const CampaignsPanel = lazy<any>(() => import('./panel/campaigns/campaign-panel'));
const CreateCampaignContainer = lazy<any>(
  () => import('./panel/campaigns/createCampaignContainer')
);
const RcsCampaignBuilder = lazy<any>(() => import('./panel/campaigns/rcs/RcsCampaignBuilder'));
const CustomersPanel = lazy<any>(() => import('./panel/customers/customers-panel'));
const StoreEquipmentPanel = lazy<any>(() =>
  import('./panel/equipment/StoreEquipmentPanel').then((m) => m.StoreEquipmentPanel)
);
const StoreOptinPanel = lazy<any>(() => import('./panel/optin/StoreOptinPanel'));
const StoreQuickbooksPanel = lazy<any>(() => import('./panel/quickbooks/StoreQuickbooksPanel'));
const QrDuetMUI = lazy<any>(() => import('./panel/qr/QrContainer'));
const StoreAudienceOverview = lazy<any>(() => import('./panel/sweepstakes/StoreAudienceOverview'));
const StoreSweepstakeStats = lazy<any>(() => import('./panel/sweepstakes/StoreSweepstakeStats'));
const OptinConfirmationCard = lazy<any>(() => import('./panel/sweepstakes/OptinConfirmationCard'));
const CampaignHoldCard = lazy<any>(() => import('./panel/sweepstakes/CampaignHoldCard'));
const WelcomeCouponsPanel = lazy<any>(() => import('./panel/welcome-coupons/WelcomeCouponsPanel'));
const ReferralRewardsPanel = lazy<any>(
  () => import('./panel/referral-rewards/ReferralRewardsPanel')
);
const StoreBrandPanel = lazy<any>(() => import('./panel/brand/StoreBrandPanel'));
const StoreCircularPanel = lazy<any>(() => import('./panel/circular/StoreCircularPanel'));

interface Props {
  /** Sección de la URL ya resuelta; `undefined` si el `?tag=` no existe. */
  section: StoreSection | undefined;
  /** El rol del usuario puede entrar a esta sección. */
  canAccess: boolean;
  action: string | null;
  /** Entró a crear campaña en una tienda desactivada. */
  createBlocked: boolean;
  storeId: string;
  store: Store | undefined;
  isLoading: boolean;
  error: unknown;
  onRetry: () => void;
  onGoToSection: (id: string) => void;
  /** Al terminar de crear una campaña se vuelve a la lista. */
  onCampaignCreated: () => void;
}

/** Sender real de la tienda. Alimenta el sourceTn de la campaña, así que nunca
 *  puede caer al teléfono del local ni a un texto de UI. */
function getProviderPhoneNumber(store: Store): string {
  return store.infobipSenderId || DEFAULT_INFOBIP_SENDER;
}

const SectionContent: FC<{
  sectionId: string;
  action: string | null;
  storeId: string;
  store: Store;
  onCampaignCreated: () => void;
}> = ({ sectionId, action, storeId, store, onCampaignCreated }) => {
  switch (sectionId) {
    case 'campaigns':
      if (action === 'create-rcs') {
        return (
          <Box
            px={{ xs: 1, md: 2 }}
            pt={2}
            pb={4}
          >
            <RcsCampaignBuilder
              storeId={storeId}
              storeSlug={store.slug || ''}
              storeName={store.name || ''}
              phoneNumber={getProviderPhoneNumber(store)}
              totalAudience={store.customerCount || 0}
              onCreate={onCampaignCreated}
            />
          </Box>
        );
      }
      if (action === 'create') {
        return (
          <Box
            px={{ xs: 1, md: 2 }}
            pt={2}
          >
            <CreateCampaignContainer
              provider={store.provider}
              phoneNumber={getProviderPhoneNumber(store)}
              totalAudience={store.customerCount || 0}
              storeId={storeId}
              onCreate={onCampaignCreated}
            />
          </Box>
        );
      }
      return (
        <CampaignsPanel
          storeId={storeId}
          storeName={store.name || ''}
        />
      );

    case 'circular':
      return (
        <StoreCircularPanel
          storeId={storeId}
          storeSlug={store.slug || ''}
          storeName={store.name}
          provider={store.provider}
          infobipSenderId={store.infobipSenderId}
          address={(store as any).address || ''}
          circularssUrl={(store as any).circularssUrl || ''}
          listsPhone={(store as any).listsPhone || ''}
          listsPhoneEnabled={Boolean((store as any).listsPhoneEnabled)}
          listsEnabled={(store as any).listsEnabled !== false}
          listsLinkUrl={(store as any).listsLinkUrl || ''}
          flyerOnly={(store as any).flyerOnly === true}
          circularPriority={store.circularPriority || 'circularss'}
        />
      );

    case 'billing':
      return (
        <StoreBillingPanel
          storeId={storeId}
          storeName={store.name}
          pricing={(store as any)?.pricing}
        />
      );

    case 'quickbooks':
      return (
        <StoreQuickbooksPanel
          storeId={storeId}
          storeName={store.name}
        />
      );

    case 'customers':
      return (
        <CustomersPanel
          storeId={storeId}
          storeName={store.name}
          provider={store.provider}
          slug={store.slug}
          linktreeStoreSlug={store.linktreeStoreSlug}
        />
      );

    case 'cajeras':
      return (
        <CajerasPanel
          storeId={storeId}
          storeName={store.name}
          customerCount={store.customerCount}
        />
      );

    case 'ads':
      return <PromoDashboard storeId={storeId} />;

    case 'equipment':
      return (
        <StoreEquipmentPanel
          store={store}
          storeId={storeId}
        />
      );

    case 'brand':
      return (
        <StoreBrandPanel
          storeId={storeId}
          store={store}
        />
      );

    case 'general-info':
      return (
        <Box p={3}>
          <StoreProfilePanel store={store} />
        </Box>
      );

    case 'sweepstakes':
      return (
        <Box p={3}>
          <Typography
            variant="h5"
            gutterBottom
          >
            Sorteo
          </Typography>
          <ActiveSweepstakeCard storeId={storeId} />
          <Box mt={4}>
            <OptinConfirmationCard store={store} />
          </Box>
          <Box mt={4}>
            <CampaignHoldCard store={store} />
          </Box>
          <Box mt={4}>
            <StoreAudienceOverview storeId={storeId} />
          </Box>
          <Box mt={4}>
            <StoreSweepstakeStats storeId={storeId} />
          </Box>
        </Box>
      );

    case 'welcome-coupons':
      return <WelcomeCouponsPanel storeId={storeId} />;

    case 'referral-rewards':
      return <ReferralRewardsPanel storeId={storeId} />;

    case 'opt-in':
      return <StoreOptinPanel storeId={storeId} />;

    case 'qr':
      return (
        <Box p={3}>
          <QrDuetMUI storeId={storeId} />
        </Box>
      );

    default:
      return null;
  }
};

/**
 * Decide qué se ve en el área de contenido. Primero las razones para NO mostrar
 * la sección (cargando, error, no existe, sin permiso, tienda desactivada) y
 * recién después el panel.
 */
export const StoreContentRouter: FC<Props> = ({
  section,
  canAccess,
  action,
  createBlocked,
  storeId,
  store,
  isLoading,
  error,
  onRetry,
  onGoToSection,
  onCampaignCreated,
}) => {
  if (isLoading) return <ContentLoadingSkeleton />;

  if (error || !store) {
    return (
      <ContentNotice
        icon={<ErrorOutlineRoundedIcon />}
        tone="error"
        title="No se pudo cargar la tienda"
        hint="Verifica tu conexión e intenta de nuevo."
        actionLabel="Reintentar"
        onAction={onRetry}
      />
    );
  }

  if (!section) {
    return (
      <ContentNotice
        icon={<SearchOffRoundedIcon />}
        title="Esta sección no existe"
        hint="El enlace puede estar viejo o mal escrito. Elige una sección del menú."
        actionLabel="Ir al perfil de la tienda"
        onAction={() => onGoToSection(DEFAULT_SECTION)}
      />
    );
  }

  if (!canAccess) {
    return (
      <ContentNotice
        icon={<LockOutlinedIcon />}
        tone="warning"
        title={`Tu usuario no tiene acceso a ${section.label}`}
        hint="Si la necesitas para tu trabajo, pídele el acceso a un administrador."
        actionLabel="Ir al perfil de la tienda"
        onAction={() => onGoToSection(DEFAULT_SECTION)}
      />
    );
  }

  if (createBlocked) {
    return (
      <ContentNotice
        icon={<BlockRoundedIcon />}
        tone="error"
        title="Tienda inactiva"
        hint="Esta tienda está desactivada. Actívala en su perfil para poder crear campañas."
        actionLabel="Ir al perfil de la tienda"
        onAction={() => onGoToSection(DEFAULT_SECTION)}
      />
    );
  }

  return (
    <SectionContent
      sectionId={section.id}
      action={action}
      storeId={storeId}
      store={store}
      onCampaignCreated={onCampaignCreated}
    />
  );
};
