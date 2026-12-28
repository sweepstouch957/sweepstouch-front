'use client';

import { useBrands } from '@/hooks/fetching/brands/useBrands';
import type { Store } from '@/services/store.service';
import BrandForm, { type BrandOption } from './BrandForm';
import { useSaveStoreBrand } from './use-save-store-brand';

const NO_BRANDS: BrandOption[] = [];

/**
 * Marca y colores (`?tag=brand`). Contenedor: trae las marcas del catálogo y
 * guarda; el formulario sólo pinta y valida.
 */
export default function StoreBrandPanel({ storeId, store }: { storeId: string; store: Store }) {
  const brands = useBrands();
  const saveBrand = useSaveStoreBrand(storeId, store);

  return (
    <BrandForm
      store={store}
      storeName={store.name}
      brands={Array.isArray(brands.data) ? brands.data : NO_BRANDS}
      brandsLoading={brands.isLoading}
      brandsFailed={brands.isError}
      saving={saveBrand.isPending}
      onSubmit={saveBrand.mutateAsync}
    />
  );
}
