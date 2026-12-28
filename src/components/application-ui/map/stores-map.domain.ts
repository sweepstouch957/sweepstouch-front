import type { Store } from '@/services/store.service';
import { textHas } from '@/utils/text';
import { hasLocation } from './geo';

export type StatusFilter = 'all' | 'active' | 'inactive';

export interface StoreMapFilters {
  search: string;
  status: StatusFilter;
  /** Sólo dígitos. Vacío = sin límite. */
  minCustomers: string;
  maxCustomers: string;
}

export const NO_FILTERS: StoreMapFilters = {
  search: '',
  status: 'all',
  minCustomers: '',
  maxCustomers: '',
};

export function countActiveFilters(filters: StoreMapFilters) {
  return [
    filters.search.trim() !== '',
    filters.status !== 'all',
    filters.minCustomers !== '',
    filters.maxCustomers !== '',
  ].filter(Boolean).length;
}

export function filterStores(stores: Store[], filters: StoreMapFilters): Store[] {
  const min = filters.minCustomers !== '' ? Number(filters.minCustomers) : null;
  const max = filters.maxCustomers !== '' ? Number(filters.maxCustomers) : null;

  return stores.filter((store) => {
    const customers = store.customerCount || 0;
    if (!textHas(store.name, filters.search)) return false;
    if (filters.status === 'active' && !store.active) return false;
    if (filters.status === 'inactive' && store.active) return false;
    if (min !== null && customers < min) return false;
    if (max !== null && customers > max) return false;
    return true;
  });
}

export interface StoresSummary {
  stores: number;
  active: number;
  customers: number;
  /** Tiendas sin coordenadas: están en la lista pero el mapa no las puede mostrar. */
  withoutLocation: number;
}

export function summarizeStores(stores: Store[]): StoresSummary {
  return {
    stores: stores.length,
    active: stores.filter((store) => store.active).length,
    customers: stores.reduce((sum, store) => sum + (store.customerCount || 0), 0),
    withoutLocation: stores.filter((store) => !hasLocation(store)).length,
  };
}

export async function exportStoresToExcel(stores: Store[]) {
  // La librería pesa: se baja sólo cuando alguien pide el archivo.
  const XLSX = await import('xlsx');
  const rows = stores.map((store) => ({
    Tienda: store.name,
    Clientes: store.customerCount,
    Activa: store.active ? 'Sí' : 'No',
    Dirección: store.address,
    'Código postal': store.zipCode,
  }));
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(rows), 'Tiendas');
  XLSX.writeFile(workbook, 'tiendas.xlsx');
}
