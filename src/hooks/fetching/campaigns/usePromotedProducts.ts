import {
  promotedProductsService,
  type PromotedProduct,
  type PromotedProductsParams,
  type PromotedProductsReport,
} from '@/services/promotedProducts.service';
import { keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query';

// Las lecturas del arte cambian cada 6 horas como mucho: no hace falta volver a pedir antes.
const STALE_TIME = 1000 * 60 * 30;

const cleanParams = ({ from, to, storeId }: PromotedProductsParams): PromotedProductsParams =>
  storeId ? { from, to, storeId } : { from, to };

/** Opciones de la lista completa: también las usa la descarga CSV (queryClient.fetchQuery). */
export const promotedProductsListOptions = (params: PromotedProductsParams) =>
  queryOptions<PromotedProduct[]>({
    queryKey: ['promoted-products', 'list', cleanParams(params)],
    queryFn: () => promotedProductsService.getProducts(cleanParams(params)),
    staleTime: STALE_TIME,
  });

/**
 * Resumen del reporte (gráficas, calendario, tiendas y el top de productos). Liviano: es lo
 * único que se pide al abrir la página. Al cambiar de filtro se sigue mostrando lo anterior
 * mientras llega lo nuevo, para que la pantalla no parpadee.
 */
export function usePromotedProductsSummary(params: PromotedProductsParams) {
  return useQuery<PromotedProductsReport>({
    queryKey: ['promoted-products', 'summary', cleanParams(params)],
    queryFn: () => promotedProductsService.getSummary(cleanParams(params)),
    enabled: !!params.from && !!params.to,
    staleTime: STALE_TIME,
    placeholderData: keepPreviousData,
  });
}

/** Ranking completo (miles de filas): sólo se pide cuando `enabled` (pestaña Productos). */
export function usePromotedProductsList(params: PromotedProductsParams, enabled: boolean) {
  return useQuery({
    ...promotedProductsListOptions(params),
    enabled: enabled && !!params.from && !!params.to,
    placeholderData: keepPreviousData,
  });
}
