'use client';

/** Queries y mutaciones propias del estado de la lista. Los toasts viven acá. */
import { circularService } from '@/services/circular';
import { useMutation, useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { hasActiveJobs } from '../domain/import-jobs';
import { useRefreshStoreData } from '../hooks';
import { circularKeys } from '../query-keys';
import { type Ruling } from './utils';

const errMsg = (e: any, fallback: string) => e?.response?.data?.error || fallback;

// Importaciones de campañas de la semana: una fallida o atrasada se ve ACÁ, con Reintentar.
// (5 oct: el flyer de Morris Ave falló por cuota de la IA y nadie lo vio hasta el día.)
export function useImportJobs(storeSlug: string) {
  return useQuery({
    queryKey: circularKeys.importJobs(storeSlug),
    queryFn: () => circularService.getImportJobs(storeSlug),
    enabled: !!storeSlug,
    refetchInterval: (query) => (hasActiveJobs(query.state.data?.jobs) ? 5000 : false),
  });
}

export function useRetryImportJob(onDone: () => void) {
  return useMutation({
    mutationFn: (id: string) => circularService.retryImportJob(id),
    onSuccess: () => {
      onDone();
      toast.success(
        'Reintentando: la IA vuelve a leer el arte. El aviso desaparece cuando termine.'
      );
    },
    onError: (e: any) => toast.error(errMsg(e, 'No se pudo reintentar')),
  });
}

/** Ver el flyer que manda: imagen directa o portada del PDF (el servidor la cachea). */
export function useRulingPreview(onOpen: (url: string, title: string) => void) {
  return useMutation({
    mutationFn: async (r: Ruling | null) => {
      if (!r) throw new Error('Sin flyer vigente');
      return (await circularService.getPreviewImage(r.id)).url;
    },
    onSuccess: (url, r) => onOpen(url, r?.title || 'Flyer vigente'),
    onError: (e: any) => toast.error(errMsg(e, 'No se pudo abrir el flyer de hoy')),
  });
}

// "Que los agentes lo arreglen": Yami deja visibles sólo los del flyer y quita duplicados,
// Vanessa lo audita página por página, y la revisión diaria deja lo dudoso en Agentes IA.
export function useAgentsFix(storeSlug: string) {
  const refresh = useRefreshStoreData(storeSlug);
  return useMutation({
    mutationFn: async (r: Ruling | null) => {
      // Asta primero: limpieza fija de lo guardado (precios "9$95", regular absurdo,
      // "at the counter"/límite/compra mínima repetidos en la letra chica).
      await circularService.catalogCleanup(storeSlug, true).catch(() => null);
      const v = await circularService.syncVisibility(storeSlug);
      // La lista ya quedó arreglada: si la auditoría no arranca se avisa, pero no se da todo
      // por fallido (antes salía "No se pudo…" con la visibilidad ya cambiada).
      const audit = !r?.hasFile
        ? 'none'
        : await circularService.runAudit(r.id).then(
            () => 'running',
            () => 'failed'
          );
      await circularService.runProductReview(storeSlug).catch(() => null);
      return { ...v, audit };
    },
    onSuccess: (v) => {
      const done = `Listo: ${v.inCircular} del flyer visibles · ${v.hidden} ocultados${
        v.duplicates ? ` · ${v.duplicates} repetidos quitados` : ''
      }.`;
      if (v.audit === 'failed')
        toast(`${done} La revisión página por página no arrancó: pídela en Ajustes → Avanzado.`, {
          icon: '⚠️',
          duration: 9000,
        });
      else
        toast.success(
          v.audit === 'running'
            ? `${done} La IA sigue revisando página por página; lo dudoso sale en «Hoy».`
            : done,
          { duration: 9000 }
        );
    },
    onError: (e: any) => toast.error(errMsg(e, 'La IA no pudo empezar el arreglo')),
    // También si falla a medias: la limpieza de Asta pudo haber cambiado productos.
    onSettled: refresh,
  });
}

// El último día del flyer vale completo (hasta 23:59 NY). Si quedó cargado como "el 11 a las
// 00:00" la lista se vacía antes de tiempo: esto lo corrige y vuelve a armar la lista.
export function useFixEndOfDay(storeSlug: string) {
  const refresh = useRefreshStoreData(storeSlug);
  return useMutation({
    mutationFn: (until: string) => circularService.fixEndOfDay(storeSlug, until),
    onSuccess: (v) => {
      refresh();
      if (!v.fixed.length)
        toast.success('Las fechas ya terminan a las 11:59 pm de Nueva York: nada que corregir');
      else
        toast.success(
          `Fechas corregidas en ${v.fixed.length} (hasta las 11:59 pm de Nueva York)${
            v.fixed.some((f) => f.revived) ? ' · productos de vuelta en la lista' : ''
          }`,
          { duration: 8000 }
        );
    },
    onError: (e: any) => toast.error(errMsg(e, 'No se pudieron corregir las fechas')),
  });
}
