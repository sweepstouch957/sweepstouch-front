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
  /** Total de productos distintos del período (`products` puede venir recortado al top). */
  distinctProducts: number;
  /** Fecha de la campaña más nueva cuyo arte ya se leyó: lo posterior no entra. */
  coveredUntil: string | null;
  products: PromotedProduct[];
  /** Meses con campañas ("2026-01"…) y, por mes, las campañas con productos. */
  months: string[];
  campaignsByMonth: number[];
  /** Los 3 productos más promocionados: en cuántas campañas salieron cada mes. */
  trend: { key: string; name: string; counts: number[] }[];
  /** Calendario: por día (hora de Nueva York), campañas con productos y lo que más salió. */
  days: PromotedDay[];
  /** Campañas con productos por día de la semana, de lunes a domingo. */
  weekdays: number[];
  brands: PromotedBrand[];
  stores: PromotedStore[];
  occasions: PromotedOccasion[];
}

export interface PromotedDay {
  date: string; // YYYY-MM-DD
  campaigns: number;
  top: string[];
}

export interface PromotedBrand {
  name: string;
  campaigns: number;
  products: number;
}

export interface PromotedStore {
  id: string;
  name: string;
  campaigns: number;
  /** Productos distintos que promocionó. */
  products: number;
  sent: number;
  top: { name: string; campaigns: number }[];
}

/** Fecha especial del calendario de la empresa y qué se promocionó la semana que termina en ella. */
export interface PromotedOccasion {
  date: string;
  title: string;
  type: 'feriado' | 'festividad' | 'cultural' | 'comercial';
  /** Primer día de la semana analizada. */
  from: string;
  campaigns: number;
  top: { name: string; campaigns: number }[];
  /** Lo distintivo de la fecha: `lift` = veces que sale respecto de lo normal del período. */
  featured: { name: string; campaigns: number; lift: number }[];
}

export interface PromotedProductsParams {
  from: string; // YYYY-MM-DD
  to: string;
  storeId?: string;
}

const BASE = '/campaigns/promoted-products';

export const promotedProductsService = {
  /** Liviano: gráficas, calendario, tiendas y sólo los primeros productos (los del top). */
  getSummary: async (params: PromotedProductsParams): Promise<PromotedProductsReport> => {
    const { data } = await api.get(BASE, { params: { ...params, view: 'summary' } });
    return data;
  },
  /** El ranking completo (miles de filas): sólo para la pestaña Productos y la descarga. */
  getProducts: async (params: PromotedProductsParams): Promise<PromotedProduct[]> => {
    const { data } = await api.get(BASE, { params: { ...params, view: 'products' } });
    return data.products;
  },
};
