'use client';

import { useKioskDevices } from '@/hooks/fetching/kiosk/useKioskDevices';
import { campaignClient, type FilterStatsResponse } from '@/services/campaing.service';
import type { Store } from '@/services/store.service';
import { useQuery } from '@tanstack/react-query';
import { format, subDays } from 'date-fns';
import MerchantAccessCard from './MerchantAccessCard';
import { buildProfileValues } from './profile-form';
import { ProfileKpis, StoreHealthCard, type ProfileSummaryData } from './ProfileSummary';
import StoreProfileForm from './StoreProfileForm';
import { useMerchantAccess } from './use-merchant-access';
import { useSaveStoreProfile } from './use-save-store-profile';

/** Campañas que ya salieron: completadas o en curso. Borradores, agendadas y canceladas no. */
const SENT_STATUSES = ['completed', 'active'];

const FIVE_MINUTES = 1000 * 60 * 5;

/** Cuántas campañas ya salieron; `null` mientras no hay respuesta. */
const sentCount = (stats: FilterStatsResponse | undefined): number | null =>
  stats ? SENT_STATUSES.reduce((sum, status) => sum + (stats.byStatus?.[status] ?? 0), 0) : null;

/**
 * Perfil de la tienda (`?tag=general-info`). Contenedor: junta los datos del
 * servidor y se los pasa al formulario y a las tarjetas, que sólo pintan.
 */
export default function StoreProfilePanel({
  store,
  onGoToSection,
}: {
  store: Store;
  /**
   * Abre otra sección del panel (`equipment`, `campaigns`). Con ella, los
   * pendientes de "Salud de la tienda" llevan a donde se resuelven.
   */
  onGoToSection?: (id: string) => void;
}) {
  const storeId = String(store._id);
  const saveProfile = useSaveStoreProfile(storeId);
  const merchantAccess = useMerchantAccess(store);

  // El mismo servicio que alimenta la pantalla de Campañas.
  const campaignStats = useQuery({
    queryKey: ['store-campaign-stats', store._id],
    enabled: Boolean(store._id),
    staleTime: FIVE_MINUTES,
    queryFn: () => campaignClient.getFilterStats({ storeId }),
  });

  // Las de los últimos 7 días, para saber si la tienda está recibiendo campañas.
  const today = format(new Date(), 'yyyy-MM-dd');
  const weekAgo = format(subDays(new Date(), 6), 'yyyy-MM-dd');
  const weekStats = useQuery({
    queryKey: ['store-campaign-stats', store._id, 'week', weekAgo],
    enabled: Boolean(store._id),
    staleTime: FIVE_MINUTES,
    queryFn: () => campaignClient.getFilterStats({ storeId, startDate: weekAgo, endDate: today }),
  });

  // La misma consulta (y caché) que el menú lateral y "Tablets y equipos": un solo conteo.
  const kioskDevices = useKioskDevices(store.id || '');
  const devices = kioskDevices.data;

  const saved = buildProfileValues(store);
  const summary: ProfileSummaryData = {
    audience: store.customerCount ?? 0,
    campaignsSent: sentCount(campaignStats.data),
    campaignsThisWeek: sentCount(weekStats.data),
    tablets: devices
      ? { online: devices.filter((device) => device.online).length, total: devices.length }
      : null,
    startContractDate: saved.startContractDate,
    contracts: saved.contracts.length,
    contacts: saved.contactInfo.length,
  };

  return (
    <StoreProfileForm
      store={store}
      saving={saveProfile.isPending}
      onSubmit={saveProfile.mutateAsync}
      kpis={<ProfileKpis data={summary} />}
      merchantAccess={<MerchantAccessCard access={merchantAccess} />}
      renderHealth={(goToTab) => (
        <StoreHealthCard
          data={summary}
          onGoToTab={goToTab}
          onGoToSection={onGoToSection}
        />
      )}
    />
  );
}
