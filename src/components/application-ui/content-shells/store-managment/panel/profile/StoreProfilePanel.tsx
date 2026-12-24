'use client';

import { useKioskDevices } from '@/hooks/fetching/kiosk/useKioskDevices';
import { campaignClient } from '@/services/campaing.service';
import type { Store } from '@/services/store.service';
import { useQuery } from '@tanstack/react-query';
import { MERCHANT_ORIGIN, merchantSwitchUrl } from 'src/utils/sweepstouch-urls';
import MerchantAccessCard from './MerchantAccessCard';
import { buildProfileValues } from './profile-form';
import { ProfileKpis, StoreHealthCard, type ProfileSummaryData } from './ProfileSummary';
import StoreProfileForm from './StoreProfileForm';
import { useMerchantAccess } from './use-merchant-access';
import { useSaveStoreProfile } from './use-save-store-profile';

/** Campañas que ya salieron: completadas o en curso. Borradores, agendadas y canceladas no. */
const SENT_STATUSES = ['completed', 'active'];

/**
 * Perfil de la tienda (`?tag=general-info`). Contenedor: junta los datos del
 * servidor y se los pasa al formulario y a las tarjetas, que sólo pintan.
 */
export default function StoreProfilePanel({ store }: { store: Store }) {
  const storeId = String(store._id);
  const saveProfile = useSaveStoreProfile(storeId);
  const merchantAccess = useMerchantAccess(store);

  // El mismo servicio que alimenta la pantalla de Campañas.
  const campaignStats = useQuery({
    queryKey: ['store-campaign-stats', store._id],
    enabled: Boolean(store._id),
    staleTime: 1000 * 60 * 5,
    queryFn: () => campaignClient.getFilterStats({ storeId }),
  });

  // La misma consulta (y caché) que el menú lateral y "Tablets y equipos": un solo conteo.
  const kioskDevices = useKioskDevices(store.id || '');

  const saved = buildProfileValues(store);
  const stats = campaignStats.data;
  const summary: ProfileSummaryData = {
    audience: store.customerCount ?? 0,
    campaignsSent: campaignStats.isLoading
      ? null
      : SENT_STATUSES.reduce((sum, status) => sum + (stats?.byStatus?.[status] ?? 0), 0),
    audienceReached: stats?.messages ? (stats.messages.totalAudience ?? 0) : null,
    tablets: kioskDevices.isLoading
      ? null
      : kioskDevices.data?.length || store.equipment?.length || 0,
    membershipType: saved.membershipType,
    startContractDate: saved.startContractDate,
    status: saved.status,
    contracts: saved.contracts.length,
    contacts: saved.contactInfo.length,
  };

  const merchantCode = merchantAccess.credentials.accessCode;

  return (
    <StoreProfileForm
      store={store}
      saving={saveProfile.isPending}
      onSubmit={saveProfile.mutateAsync}
      merchantUrl={merchantCode ? merchantSwitchUrl(merchantCode) : MERCHANT_ORIGIN}
      kpis={<ProfileKpis data={summary} />}
      merchantAccess={
        <MerchantAccessCard
          access={merchantAccess}
          slug={saved.slug}
        />
      }
      health={<StoreHealthCard data={summary} />}
    />
  );
}
