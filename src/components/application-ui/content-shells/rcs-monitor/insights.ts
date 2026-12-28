/**
 * Las cuentas de la pantalla, sin React: se prueban solas y los componentes sólo pintan.
 */

import type {
  CustomerAnalytics,
  ProductAnalytics,
  ProductDetail,
  StoreShortlink,
  TimelinePoint,
} from '@/services/analytics.service';
import type { MonitorOrder } from '@/services/monitor.service';
import { textHas } from '@/utils/text';
import { categoryKey } from './format';

/* ─── Productos ───────────────────────────────────────────────────────────── */

export type RankedProduct = {
  product: string;
  category: string;
  price: string;
  imageUrl?: string;
  quantity: number;
  uniqueCustomers: number;
  /** Estaba en oferta en la campaña. */
  matched?: boolean;
};

/**
 * Une lo que reporta el resumen general con lo que reporta cada campaña y deja un
 * renglón por producto: suma las unidades y se queda con el mayor número de clientes.
 */
export function rankProducts(
  general: ProductAnalytics[] = [],
  byCampaign: ProductDetail[] = [],
  count: 'timesPurchased' | 'timesSelected'
): RankedProduct[] {
  const all: RankedProduct[] = [
    ...general.map((p) => ({ ...pickProduct(p), quantity: p[count] || 0 })),
    ...byCampaign.map((p) => ({ ...pickProduct(p), quantity: p.quantity || 0 })),
  ];

  const byName = new Map<string, RankedProduct>();
  for (const item of all) {
    const seen = byName.get(item.product);
    if (!seen) {
      byName.set(item.product, { ...item });
      continue;
    }
    seen.quantity += item.quantity;
    seen.uniqueCustomers = Math.max(seen.uniqueCustomers, item.uniqueCustomers);
    seen.matched = seen.matched || item.matched;
  }
  return Array.from(byName.values()).sort((a, b) => b.quantity - a.quantity);
}

function pickProduct(p: ProductAnalytics | ProductDetail) {
  return {
    product: p.product,
    category: p.category,
    price: p.price,
    imageUrl: p.imageUrl,
    uniqueCustomers: p.uniqueCustomers,
    matched: p.matched,
  };
}

export type CategoryTotal = { category: string; quantity: number; products: number };

/** Unidades y productos por categoría, de la que más mueve a la que menos. */
export function totalsByCategory(list: RankedProduct[]): CategoryTotal[] {
  const totals = new Map<string, CategoryTotal>();
  for (const item of list) {
    const category = categoryKey(item.category);
    const total = totals.get(category) ?? { category, quantity: 0, products: 0 };
    total.quantity += item.quantity;
    total.products += 1;
    totals.set(category, total);
  }
  return Array.from(totals.values()).sort((a, b) => b.quantity - a.quantity);
}

/** Filtra el ranking por categoría y por texto (nombre del producto o de la categoría). */
export function filterProducts(list: RankedProduct[], search: string, category: string | null) {
  const term = search.trim();
  return list.filter(
    (item) =>
      (!category || categoryKey(item.category) === category) &&
      (!term || textHas(item.product, term) || textHas(item.category, term))
  );
}

/** Lo que los clientes pusieron en su lista y nadie llegó a comprar. */
export function desiredNotBought(
  products: { purchased: ProductAnalytics[]; selected: ProductAnalytics[] } | undefined,
  limit = 12
) {
  const bought = new Set((products?.purchased || []).map((p) => p.product));
  return (products?.selected || []).filter((p) => !bought.has(p.product)).slice(0, limit);
}

/* ─── Clientes ────────────────────────────────────────────────────────────── */

/** El enlace de cada cliente lleva su identificador: …/rcs/<id>?store=… */
const CUSTOMER_IN_LINK = /\/rcs\/([a-f\d]{8,})/i;

/** Clientes que abrieron su enlace y no tienen ninguna compra confirmada. */
export function clickedNotBought(
  links: StoreShortlink[] = [],
  customers: CustomerAnalytics[] = [],
  limit = 12
): { id: string; name?: string }[] {
  const buyers = new Set(
    customers.filter((c) => (c.confirmedPurchases || 0) > 0).map((c) => c.customerId)
  );
  const names = new Map(
    customers.map((c) => [c.customerId, c.customerName || c.customerPhone || c.customerId])
  );

  const clicked = new Set<string>();
  for (const link of links) {
    const match = link.hits > 0 ? CUSTOMER_IN_LINK.exec(link.url) : null;
    if (match) clicked.add(match[1]);
  }
  return [...clicked]
    .filter((id) => !buyers.has(id))
    .slice(0, limit)
    .map((id) => ({ id, name: names.get(id) }));
}

/** Busca por nombre (sin acentos ni mayúsculas) o por teléfono. */
export function searchCustomers(customers: CustomerAnalytics[] = [], search: string, limit = 20) {
  const term = search.trim().toLowerCase();
  return customers
    .filter(
      (c) => !term || textHas(c.customerName || '', term) || (c.customerPhone || '').includes(term)
    )
    .slice(0, limit);
}

/* ─── Actividad ───────────────────────────────────────────────────────────── */

/** Códigos escaneados por día de la semana, de domingo (0) a sábado (6). */
export function scansByWeekday(points: TimelinePoint[] = []): number[] {
  const totals = new Array<number>(7).fill(0);
  for (const point of points) {
    const day = new Date(point.date);
    if (!Number.isNaN(day.getTime())) totals[day.getDay()] += point.scans;
  }
  return totals;
}

/* ─── Tienda ──────────────────────────────────────────────────────────────── */

export type FunnelStep = { label: string; value: number; ofPrevious: number | null };

/** Cada paso del embudo con el % que conserva respecto del paso anterior. */
export function funnelSteps(steps: { label: string; value: number }[]): FunnelStep[] {
  return steps.map((step, i) => {
    const previous = i > 0 ? steps[i - 1].value : 0;
    return {
      ...step,
      ofPrevious: previous > 0 ? Math.round((step.value / previous) * 100) : null,
    };
  });
}

export const STALE_ORDER_MINUTES = 10;

export type StaleOrder = { order: MonitorOrder; minutes: number; paid: number };

/** Pedidos pagados que la tienda todavía no empieza a preparar. */
export function staleOrders(orders: MonitorOrder[] = [], now = Date.now()): StaleOrder[] {
  return orders.flatMap((order) => {
    const paidAt = new Date(order.paidAt || order.createdAt).getTime();
    if (now - paidAt <= STALE_ORDER_MINUTES * 60_000) return [];
    return [
      {
        order,
        minutes: Math.round((now - paidAt) / 60_000),
        paid: order.subtotalCents - order.refundTotalCents,
      },
    ];
  });
}
