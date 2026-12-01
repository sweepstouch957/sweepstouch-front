// services/promotedProducts.service.ts — productos promocionados en el arte de las campañas
// (campaign-service /promoted-products). Las lecturas del arte ya están guardadas: no se vuelve a leer nada.
import { api } from '@/libs/axios';

export interface PromotedProduct {
  key: string;
  name: string;
  /** Envíos en que salió: el mismo arte a 4 tiendas cuenta 4. */
  campaigns: number;
  stores: number;
  /** Artes distintos en que apareció. */
  arts: number;
  /** Mensajes enviados en esas campañas (alcance). */
  sent: number;
  first: string;
  last: string;
  prices: string[];
  /** Cómo salió escrito en el arte. */
  variants: string[];
}

export interface PromotedProductsReport {
  campaigns: number;
  campaignsWithProducts: number;
  /** Fecha de la campaña más nueva cuyo arte ya se leyó: lo posterior no entra. */
  coveredUntil: string | null;
  products: PromotedProduct[];
  /** Meses con campañas ("2026-01"…) y, por mes, las campañas con productos. */
  months: string[];
  campaignsByMonth: number[];
  /** Los 3 productos más promocionados: en cuántas campañas salieron cada mes. */
  trend: { key: string; name: string; counts: number[] }[];
}

export interface PromotedProductsParams {
  from: string; // YYYY-MM-DD
  to: string;
  storeId?: string;
}

const BASE = '/campaigns/promoted-products';

export const promotedProductsService = {
  get: async (params: PromotedProductsParams): Promise<PromotedProductsReport> => {
    const { data } = await api.get(BASE, { params });
    return data;
  },
};
