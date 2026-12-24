'use client';

/** Escrituras del catálogo: cada una con su toast y sus invalidaciones. */
import { useAuth } from '@/hooks/use-auth';
import { circularService, type StoreProduct } from '@/services/circular';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { regularFromPrice } from '../domain/prices';
import { circularKeys } from '../query-keys';
import type { PendingPatch, ProductPatch, Revert, SourceKind } from './constants';
import { plural } from './utils';

/** Nombre de quien edita: los agentes aprenden de esa persona y lo dicen en la bitácora. */
function useEditorName() {
  const { user } = useAuth();
  return [user?.firstName, user?.lastName].filter(Boolean).join(' ');
}

const apiError = (e: any, fallback: string) => e?.response?.data?.error || fallback;

/**
 * Recarga lo que cambia al tocar un producto: todas las páginas del catálogo, el resumen de
 * la cabecera ("N visibles", "N sin foto") y Próximos. Antes sólo iba el catálogo y los
 * números de arriba quedaban viejos después de ocultar, borrar o sincronizar.
 */
export function useRefreshCatalog(storeSlug: string) {
  const qc = useQueryClient();
  return useCallback(() => {
    qc.invalidateQueries({ queryKey: circularKeys.catalog(storeSlug) });
    qc.invalidateQueries({ queryKey: circularKeys.catalogSummary(storeSlug) });
    qc.invalidateQueries({ queryKey: circularKeys.upcoming(storeSlug) });
  }, [qc, storeSlug]);
}

/** Edición en línea de las filas. Callbacks estables: las filas son memo. */
export function useProductPatches(storeSlug: string) {
  const qc = useQueryClient();
  const refresh = useRefreshCatalog(storeSlug);
  const editedBy = useEditorName();
  // `revert` viaja en las variables (no como callback de mutate): así corre para CADA guardado
  // que falla, aunque se editen dos celdas seguidas.
  const { mutate: patchMutate } = useMutation({
    mutationFn: ({ id, body }: { id: string; body: ProductPatch; revert?: Revert }) =>
      circularService.updateStoreProduct(id, { ...body, ...(editedBy ? { editedBy } : {}) }),
    onSuccess: (_d, { body }) => {
      refresh();
      // Categoría nueva: las opciones se piden DESPUÉS de guardar (antes se pedían con el
      // PATCH todavía en camino y la nueva podía no venir).
      if ('category' in body)
        qc.invalidateQueries({ queryKey: circularKeys.categories(storeSlug) });
    },
    onError: (e: any, { revert }) => {
      // No se guardó: la celda vuelve a lo que tiene el servidor (antes quedaba lo escrito).
      revert?.();
      toast.error(apiError(e, 'No se pudo guardar'));
    },
  });
  // Producto con precio esperando fecha: la celda edita el que VA a salir (pending), por la
  // misma ruta que el modal. Antes escribía `price` y pisaba el de hoy (Orden 1).
  const { mutate: patchPendingMutate } = useMutation({
    mutationFn: ({ id, body }: { id: string; body: PendingPatch; revert?: Revert }) =>
      circularService.updatePending(id, body),
    onSuccess: refresh,
    onError: (e: any, { revert }) => {
      revert?.();
      toast.error(apiError(e, 'No se pudo guardar el precio futuro'));
    },
  });

  const onPatch = useCallback(
    (id: string, body: ProductPatch, revert?: Revert) => patchMutate({ id, body, revert }),
    [patchMutate]
  );
  const onPatchPending = useCallback(
    (id: string, body: PendingPatch, revert?: Revert) =>
      patchPendingMutate({ id, body, revert }),
    [patchPendingMutate]
  );
  const onCategory = useCallback(
    (id: string, category: string) => patchMutate({ id, body: { category } }),
    [patchMutate]
  );
  return { onPatch, onPatchPending, onCategory };
}

/** Orden de las listas por arrastre: se muestra el orden nuevo mientras se guarda. */
export function useSaveOrder() {
  const qc = useQueryClient();
  const [pendingOrder, setPendingOrder] = useState<{ store: string; ids: string[] } | null>(null);
  const mutation = useMutation({
    mutationFn: ({ store, ids, offset }: { store: string; ids: string[]; offset?: number }) =>
      circularService.saveCatalogOrder(store, ids, offset || 0),
    onMutate: async (order) => {
      setPendingOrder(order);
      await qc.cancelQueries({ queryKey: circularKeys.catalog(order.store) });
    },
    onSuccess: () => toast.success('Orden guardado para las listas.'),
    onError: (error: Error) => toast.error(error.message || 'No se pudo guardar el orden.'),
    onSettled: async (_data, _error, order) => {
      try {
        // Se recarga aunque falle a medias: la pantalla muestra lo que el backend guardó.
        await qc.invalidateQueries({ queryKey: circularKeys.catalog(order.store) });
      } finally {
        setPendingOrder(null);
      }
    },
  });
  return { ...mutation, pendingOrder };
}

export function useRemoveProduct(storeSlug: string) {
  const refresh = useRefreshCatalog(storeSlug);
  return useMutation({
    mutationFn: (id: string) => circularService.deleteStoreProduct(id),
    onSuccess: () => {
      toast.success('Producto eliminado');
      refresh();
    },
    onError: (e: any) => toast.error(apiError(e, 'No se pudo eliminar')),
  });
}

/** Limpieza IA de los recortes feos del catálogo (texto, precios, vecinos).
 *  Corre en el servidor ~10 s por imagen: se refresca la tabla en 1 y 3 min. */
export function useCleanImages(storeSlug: string) {
  const refresh = useRefreshCatalog(storeSlug);
  // Refrescos diferidos de la limpieza de imágenes: se cancelan al desmontar.
  const lateTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => lateTimers.current.forEach(clearTimeout), []);
  return useMutation({
    mutationFn: () => circularService.cleanCatalogImages(storeSlug),
    onSuccess: (d) => {
      if (!d.queued && !d.verifying) {
        toast.success('Todas las imágenes ya están limpias');
        return;
      }
      toast.success(
        d.queued
          ? `Limpiando ${d.queued} imágenes con IA… se van actualizando solas`
          : `Revisando ${d.verifying} fotos: las que no coincidan con su producto se regeneran solas`
      );
      // El refetchInterval del catálogo (mientras `cleaning`) ya lo va refrescando: estos
      // dos son el respaldo si el flag se apaga antes de que caigan las últimas fotos (y
      // ponen al día el "N sin foto" de la cabecera).
      lateTimers.current.forEach(clearTimeout);
      lateTimers.current = [setTimeout(refresh, 60_000), setTimeout(refresh, 180_000)];
    },
    onError: (e: any) => toast.error(apiError(e, 'No se pudo iniciar la limpieza')),
  });
}

/** Borrar todo: para empezar de cero cuando la lectura o las imágenes salieron mal. */
export function useClearCatalog(storeSlug: string) {
  const qc = useQueryClient();
  const refresh = useRefreshCatalog(storeSlug);
  return useMutation({
    mutationFn: (circulars: boolean) => circularService.clearCatalog(storeSlug, { circulars }),
    onSuccess: (d) => {
      toast.success(
        `${d.deleted} productos borrados${
          d.circulars ? ` · ${d.circulars} circular(es) vaciado(s)` : ''
        }`
      );
      refresh();
      qc.invalidateQueries({ queryKey: circularKeys.circulars(storeSlug) });
    },
    onError: (e: any) => toast.error(apiError(e, 'No se pudo borrar')),
  });
}

/** El botón inteligente: visibles = SOLO los productos del último circular. */
export function useSyncVisibility(storeSlug: string) {
  const refresh = useRefreshCatalog(storeSlug);
  const by = useEditorName();
  return useMutation({
    mutationFn: (only: SourceKind) => circularService.syncVisibility(storeSlug, only, by),
    onSuccess: (d, only) => {
      toast.success(
        d.circularId
          ? `"${d.circularTitle}": ${d.inCircular} visibles · ${d.hidden} ocultados${
              d.duplicates ? ` · ${d.duplicates} duplicados quitados` : ''
            }`
          : `Sin ${only === 'flyer' ? 'flyer de campaña' : 'circular'} vigente hoy: ${
              d.hidden
            } productos ocultados`
      );
      refresh();
    },
    onError: (e: any) => toast.error(apiError(e, 'No se pudo sincronizar la visibilidad')),
  });
}

/** Completa TODOS los regulares faltantes con la regla del backend (+25%). */
export function useFillRegulars(storeSlug: string) {
  const refresh = useRefreshCatalog(storeSlug);
  return useMutation({
    mutationFn: async (missing: StoreProduct[]) => {
      for (const p of missing) {
        await circularService.updateStoreProduct(p._id, {
          originalPrice: regularFromPrice(p.price)!,
          hasOffer: true,
        } as any);
      }
      return missing.length;
    },
    onSuccess: (n) => {
      toast.success(
        `${n} precio${plural(n, '', 's')} regular${plural(n, '', 'es')} calculado${plural(
          n,
          '',
          's'
        )}`
      );
      refresh();
    },
    onError: (e: any) => {
      toast.error(apiError(e, 'No se pudieron calcular todos'));
      refresh();
    },
  });
}
