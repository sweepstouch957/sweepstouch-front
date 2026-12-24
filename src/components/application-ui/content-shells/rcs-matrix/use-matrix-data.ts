'use client';

import { useRcsMatrix } from '@/hooks/fetching/rcs-matrix/useRcsMatrix';
import { useShopperStatus } from '@/hooks/fetching/rcs-matrix/useShopperStatus';
import type { MatrixRow } from '@/services/rcs-matrix.service';
import { phoneKey } from '@/services/shopper-whatsapp.service';
import { getAllStores } from '@/services/store.service';
import { useQuery } from '@tanstack/react-query';
import { useCallback, useDeferredValue, useMemo } from 'react';
import {
  computeKpis,
  groupByPerson,
  mergeRows,
  storeLoad,
  type PersonRow,
  type Range,
} from './matrix-model';
import { ANSWERED, waState, type WaState } from './whatsapp-bot';

/** Respuesta al WhatsApp por la que se filtra ('all' = sin filtro). */
export type WaFilter = 'all' | WaState;

export interface MatrixFilters {
  range: Range;
  /** Slug de la tienda o 'all'. */
  store: string;
  q: string;
  waFilter: WaFilter;
}

/** Logo y clientes registrados de una tienda, para la columna de tiendas. */
export interface StoreInfo {
  image?: string;
  customerCount?: number;
}

/**
 * Todo lo que la Matriz lee y deriva: pedidos y listas del período, la respuesta
 * de cada persona al WhatsApp automático y las personas que quedan con los
 * filtros puestos. Lo derivado puro vive en matrix-model.ts.
 */
export function useMatrixData(
  filters: MatrixFilters,
  attended: { isAttended: (key: string) => boolean; count: number }
) {
  const { range, store, waFilter } = filters;
  const { isAttended, count: attendedCount } = attended;
  const q = useDeferredValue(filters.q);

  const ordersQ = useRcsMatrix({ kind: 'orders', ...range, store: 'all' });
  const listsQ = useRcsMatrix({ kind: 'lists', ...range, store: 'all' });

  const all = useMemo(
    () => mergeRows(ordersQ.data?.items, listsQ.data?.items),
    [ordersQ.data, listsQ.data]
  );
  const kpis = useMemo(() => computeKpis(all), [all]);

  const phones = useMemo(
    () => [...new Set(all.map((r) => r.customerPhone).filter(Boolean))],
    [all]
  );
  const customerIds = useMemo(
    () => [...new Set(all.map((r) => r.customerId).filter((id) => /^[a-f0-9]{24}$/i.test(id || '')))],
    [all]
  );
  const { data: wa } = useShopperStatus(phones, customerIds);

  /** Respuesta de una persona: por su teléfono o, si contestó desde otro, por su cliente. */
  const waFor = useCallback(
    (p: PersonRow) => {
      const byPhone = wa?.[phoneKey(p.phone)];
      const byCustomer = p.rows.map((r) => wa?.[r.customerId]).find(Boolean);
      // Gana el que tenga la respuesta más reciente (el teléfono puede tener sólo el envío).
      if (byCustomer?.repliedAt && (!byPhone?.repliedAt || byCustomer.repliedAt > byPhone.repliedAt)) return byCustomer;
      return byPhone ?? byCustomer;
    },
    [wa]
  );
  const waOf = useCallback((p: PersonRow): WaState => waState(waFor(p)), [waFor]);

  // Logo y clientes de cada tienda. Es el catálogo completo (cambia poco): se pide
  // una vez y se guarda.
  const { data: storeCatalog } = useQuery({
    queryKey: ['stores-basic'],
    queryFn: getAllStores,
    staleTime: 10 * 60_000,
  });
  const storeInfo = useMemo(() => {
    const map: Record<string, StoreInfo> = {};
    for (const s of storeCatalog ?? []) {
      if (s.slug) map[s.slug] = { image: s.image, customerCount: s.customerCount };
    }
    return map;
  }, [storeCatalog]);

  /** Búsqueda: nombre, teléfono, número de pedido o tienda. */
  const matches = useCallback(
    (r: MatrixRow) => {
      const needle = q.trim().toLowerCase();
      if (!needle) return true;
      return [r.customerName, r.customerPhone, r.orderNumber, r.storeName]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(needle));
    },
    [q]
  );

  // Personas de TODAS las tiendas (la columna de tiendas necesita el total) y
  // después las de la tienda elegida.
  const everyone = useMemo(() => groupByPerson(all.filter(matches)), [all, matches]);
  const stores = useMemo(() => storeLoad(everyone), [everyone]);
  const ofStore = useMemo(
    () => (store === 'all' ? everyone : everyone.filter((p) => p.storeSlug === store)),
    [everyone, store]
  );

  const waCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of ofStore) {
      const state = waOf(p);
      counts[state] = (counts[state] || 0) + 1;
    }
    return counts;
  }, [ofStore, waOf]);

  // Lo atendido sale de la lista, y el filtro de respuesta deja sólo ese estado.
  const people = useMemo(() => {
    const pending = attendedCount ? ofStore.filter((p) => !isAttended(p.key)) : ofStore;
    return waFilter === 'all' ? pending : pending.filter((p) => waOf(p) === waFilter);
  }, [ofStore, isAttended, attendedCount, waFilter, waOf]);

  /**
   * Los números del resumen, contados en UNA pasada: con 30 días son cientos de
   * personas y varios `filter` sueltos se notaban en cada render.
   */
  const summary = useMemo(() => {
    // Sólo se llama a quien contestó (1, 2, 3 o texto) y todavía no se atendió.
    let toCall = 0;
    let unpaid = 0;
    for (const p of ofStore) {
      if (ANSWERED.includes(waOf(p)) && !isAttended(p.key)) toCall++;
      if (p.queue === 'unpaid') unpaid++;
    }
    return { people: ofStore.length, toCall, unpaid, goingThisWeek: waCounts['1'] || 0, kpis };
  }, [ofStore, waOf, isAttended, waCounts, kpis]);

  const { refetch: refetchOrders } = ordersQ;
  const { refetch: refetchLists } = listsQ;
  const refetch = useCallback(() => {
    refetchOrders();
    refetchLists();
  }, [refetchOrders, refetchLists]);

  return {
    /** Personas del período y la búsqueda, de todas las tiendas. */
    everyone,
    /** Personas que quedan en la lista con todos los filtros. */
    people,
    stores,
    storeInfo,
    waStatus: wa,
    waFor,
    waOf,
    waCounts,
    summary,
    refetch,
    loading: ordersQ.isPending,
    fetching: ordersQ.isFetching || listsQ.isFetching,
    failed: ordersQ.isError,
    listsFailed: listsQ.isError,
    /** El período tiene más filas de las que entrega el servidor. */
    capped: Boolean(ordersQ.data?.capped || listsQ.data?.capped),
  };
}

export type MatrixSummary = ReturnType<typeof useMatrixData>['summary'];
