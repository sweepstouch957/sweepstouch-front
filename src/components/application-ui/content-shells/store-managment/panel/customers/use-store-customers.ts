import { customersKey } from '@/components/application-ui/tables/customers/use-customers-directory';
import { api } from '@/libs/axios';
import type { PaginatedResponse } from '@/models/pagination';
import type { Customer } from '@/services/customerService';
import { keepPreviousData, useQuery } from '@tanstack/react-query';

/** Qué parte de la base se ve: todos, los que reciben campañas o los que no. */
export type CampaignFilter = 'all' | 'on' | 'off';

export type DirectoryParams = {
  page: number;
  limit: number;
  search: string;
  filter: CampaignFilter;
};

const ACTIVE_PARAM: Record<CampaignFilter, 'true' | 'false' | undefined> = {
  all: undefined,
  on: 'true',
  off: 'false',
};

/**
 * Página del directorio de la tienda: búsqueda y filtro los resuelve el servidor
 * (`GET /customers/store/:id?search=&active=`). Los totales (`stats`) vienen siempre
 * de la base completa, sin filtrar. Cuelga de `customersKey`, así que cualquier
 * limpieza o importación que invalide esa raíz refresca la tabla y los números.
 */
export function useStoreCustomers(storeId: string, { page, limit, search, filter }: DirectoryParams) {
  return useQuery({
    queryKey: [...customersKey(storeId), { page, limit, search, filter }],
    queryFn: async () => {
      const active = ACTIVE_PARAM[filter];
      const res = await api.get<PaginatedResponse<Customer>>(`/customers/store/${storeId}`, {
        // `sort: 'recent'`: primero los que reciben y los más nuevos (sin esto salen los apagados).
        params: { page, limit, sort: 'recent', ...(search ? { search } : {}), ...(active ? { active } : {}) },
      });
      return res.data;
    },
    staleTime: 1000 * 60,
    placeholderData: keepPreviousData,
  });
}
