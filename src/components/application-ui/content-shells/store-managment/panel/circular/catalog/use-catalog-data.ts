'use client';

/** Lecturas del catálogo: la página de productos, las categorías y las imágenes para recortar. */
import { circularService, type Circular } from '@/services/circular';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { directImageOf, pickCurrent } from '../domain/circulars';
import { useStoreCirculars } from '../hooks';
import { circularKeys } from '../query-keys';
import { CATEGORIES } from '../shared';
import { PAGE_SIZE, type CatalogShow } from './constants';

/** Paginado y buscado en el servidor: 50 por página. La clave incluye página y búsqueda;
 *  invalidar circularKeys.catalog(storeSlug) sigue refrescando todas (prefijo). */
export function useCatalogPage(
  storeSlug: string,
  page: number,
  search: string,
  show: CatalogShow = 'all',
  /** Flyer/circular que manda hoy: lo usa el filtro "Flyer actual". */
  rulingId?: string
) {
  const byRuling = show === 'ruling' && !!rulingId;
  return useQuery({
    queryKey: circularKeys.catalogPage(
      storeSlug,
      page,
      search.trim(),
      byRuling ? `ruling:${rulingId}` : show
    ),
    queryFn: () =>
      circularService.getCatalogAdmin(storeSlug, {
        page,
        limit: PAGE_SIZE,
        q: search,
        ...(byRuling
          ? { circularId: rulingId, when: 'live' as const }
          : show === 'all' || show === 'ruling'
            ? {}
            : { show }),
      }),
    enabled: !!storeSlug,
    staleTime: 30_000,
    // Cada combinación página+búsqueda es una entrada de caché con 50 productos: se suelta
    // al minuto en vez de a los 10 (default global).
    gcTime: 60_000,
    placeholderData: (prev) => prev,
    // Mientras la IA limpia imágenes el catálogo se refresca solo: cada fila pasa de
    // "Generando…" a su foto final sin recargar.
    refetchInterval: (q) => (q.state.data?.cleaning ? 8000 : false),
  });
}

/** Cuántos productos quedan "Por revisar" (para el botón «Sincronizar lista» y el filtro). */
export function useReviewCount(storeSlug: string) {
  const q = useQuery({
    queryKey: circularKeys.catalogPage(storeSlug, 1, '', 'review-count'),
    queryFn: () =>
      circularService.getCatalogAdmin(storeSlug, { page: 1, limit: 1, show: 'review' }),
    enabled: !!storeSlug,
    staleTime: 30_000,
  });
  return q.data?.total ?? 0;
}

/** Las categorías las arma cada tienda: se ofrecen las suyas + la base, y se puede
 *  escribir una nueva ahí mismo. */
export function useCategoryOptions(storeSlug: string) {
  const q = useQuery({
    queryKey: circularKeys.categories(storeSlug),
    queryFn: () => circularService.getStoreCategories(storeSlug),
    enabled: !!storeSlug,
    staleTime: 60_000,
  });
  return useMemo(() => [...new Set([...(q.data || []), ...CATEGORIES])].sort(), [q.data]);
}

/** Imágenes para el editor: "Recortar circular" y "Recortar flyer". */
export function useEditorSources(storeSlug: string, editorOpen: boolean) {
  // Arte del flyer de la campaña vigente (es imagen, va directo) para "Recortar flyer".
  const { flyers } = useStoreCirculars(storeSlug);
  const campaignUrl = pickCurrent(flyers)?.fileUrl || undefined;

  // Imagen del circular para "Recortar circular". Sólo se resuelve al abrir el editor:
  // si el circular es PDF, el servidor renderiza la primera página una vez y la cachea.
  const flyer = useQuery({
    queryKey: circularKeys.flyer(storeSlug),
    enabled: editorOpen && !!storeSlug,
    staleTime: 10 * 60_000,
    queryFn: async () => {
      const all: Circular[] = (await circularService.getByStoreSummary(storeSlug))?.items ?? [];
      // Sólo circulares de verdad (PDF): el flyer de campaña va por "Recortar flyer".
      const list = all.filter((x) => x.fileKey !== 'campaign' && !x.campaign);
      const c = pickCurrent(list, (x) => !!x.fileUrl);
      if (!c) return '';
      const direct = directImageOf(c);
      if (direct) return direct as string;
      return (await circularService.getPreviewImage(c._id).catch(() => ({ url: '' }))).url || '';
    },
  });

  return { flyerUrl: flyer.data || undefined, campaignUrl };
}
