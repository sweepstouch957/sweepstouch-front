'use client';

import { AdsManagement } from './ads-management';
import { StoreAdsPanel } from './store-ads-panel';

interface PromoDashboardProps {
  storeId?: string;
}

/**
 * Anuncios. Con `storeId` es la sección «Publicidad» del panel de tienda (su
 * propio diseño); sin él, la pantalla Anuncios de todas las tiendas.
 */
export const PromoDashboard = ({ storeId }: PromoDashboardProps) =>
  storeId ? <StoreAdsPanel storeId={storeId} /> : <AdsManagement />;
