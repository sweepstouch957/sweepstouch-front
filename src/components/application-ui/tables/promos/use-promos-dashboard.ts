import { toPromoPayload, type PromoFormValues } from '@/components/application-ui/dialogs/promo/promo-form';
import { usePromos } from '@/hooks/fetching/promos/usePromos';
import { promoService, type Promo } from '@/services/promo.service';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import type { PromoFilterValues } from './promo-filters';
import { useAdsT } from './use-ads-t';

const errorText = (e: any, fallback: string) => e?.response?.data?.error || fallback;

/**
 * Listado de anuncios (de una tienda o de todas): filtros, paginación, conteos
 * por estado y las mutaciones de guardar y eliminar.
 */
export function usePromosDashboard(storeId?: string, initialFilters: PromoFilterValues = {}) {
  const t = useAdsT();
  const queryClient = useQueryClient();

  const [paging, setPaging] = useState({ page: 1, limit: 10 });
  // El panel de tienda abre en una pestaña de estado: arranca ya filtrado.
  const [filters, setFilters] = useState<PromoFilterValues>(initialFilters);

  const list = usePromos({ ...paging, storeId, ...filters });

  // Conteos por estado. Se piden aparte (1 fila cada uno) porque contados sobre la
  // página visible cambiaban al paginar y nunca sumaban el total.
  const { status: _status, ...countFilters } = filters;
  const countBase = { page: 1, limit: 1, storeId, ...countFilters };
  const all = usePromos(countBase);
  const pending = usePromos({ ...countBase, status: 'pending' });
  const completed = usePromos({ ...countBase, status: 'completed' });

  const promos = useMemo<Promo[]>(
    () => [...(list.data?.genericPromos || []), ...(list.data?.customPromos || [])],
    [list.data]
  );

  const total = all.data?.meta.total ?? 0;
  const pendingCount = pending.data?.meta.total ?? 0;
  const completedCount = completed.data?.meta.total ?? 0;
  const stats = {
    total,
    // Lo que no está pendiente ni terminado está activo ('in_progress' o el 'active' de registros viejos).
    active: Math.max(0, total - pendingCount - completedCount),
    pending: pendingCount,
    completed: completedCount,
    loading: all.isPending || pending.isPending || completed.isPending,
  };

  /** Todas las páginas y combinaciones de filtros en cache, no sólo la que se ve. */
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['promos'] });

  const save = useMutation({
    mutationFn: ({ values, editing }: { values: PromoFormValues; editing?: Promo }) => {
      const payload = toPromoPayload(values);
      const { sweepstakeId, ...withoutSweepstake } = payload;

      if (editing) {
        // Dentro de una tienda se edita SÓLO el anuncio de esa tienda. Antes, si era
        // genérico, el cambio se iba a todas las tiendas del sorteo sin avisar.
        return values.category === 'generic' && !storeId
          ? promoService.updatePromosBySweepstake(sweepstakeId, payload)
          : promoService.updatePromo(editing._id, withoutSweepstake);
      }
      if (storeId) return promoService.createPromo(payload);
      if (values.category === 'generic') {
        const { storeId: _storeId, ...generic } = payload;
        return promoService.createPromosBySweepstake(sweepstakeId, generic);
      }
      return promoService.createPromo(withoutSweepstake);
    },
    onSuccess: (res, { editing }) => {
      toast.success(res.data?.message || t(editing ? 'Ad updated' : 'Ad created'));
      return invalidate();
    },
    onError: (e) => toast.error(errorText(e, t('There was an error saving the promotion.'))),
  });

  const remove = useMutation({
    mutationFn: (id: string) => promoService.deletePromo(id),
    onSuccess: () => {
      toast.success(t('Ad deleted'));
      // Si era la última fila de la página, se retrocede: quedarse ahí mostraba una página vacía.
      if (promos.length === 1 && paging.page > 1) setPaging((p) => ({ ...p, page: p.page - 1 }));
      return invalidate();
    },
    onError: (e) => toast.error(errorText(e, t('There was an error deleting the promotion.'))),
  });

  return {
    promos,
    total: list.data?.meta.total ?? 0,
    isPending: list.isPending,
    isError: list.isError,
    retry: list.refetch,
    stats,
    page: paging.page,
    limit: paging.limit,
    setPage: (page: number) => setPaging((p) => ({ ...p, page })),
    setLimit: (limit: number) => setPaging({ page: 1, limit }),
    filters,
    hasFilters: Object.values(filters).some((v) => v !== '' && v !== undefined && v !== null),
    // Al cambiar un filtro se vuelve a la primera página: quedarse en la 4 de un
    // resultado que ahora tiene 2 muestra una tabla vacía que parece un error.
    setFilters: (next: PromoFilterValues) => {
      setFilters(next);
      setPaging((p) => ({ ...p, page: 1 }));
    },
    save,
    remove,
    invalidate,
  };
}
