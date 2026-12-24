'use client';

/** Trabajos largos del catálogo que corren en el backend y se siguen por sondeo:
 *  rescanear fotos (Gauche) y completar marca / tamaño. */
import { circularService, type CatalogSummary } from '@/services/circular';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import { circularKeys } from '../query-keys';
import type { RescanMode, SourceKind } from './constants';

type Ruling = CatalogSummary['ruling'];

type Job = { done?: number; total?: number; finishedAt?: string | null };

/** "x/y" del trabajo en curso. */
const progressOf = (job?: Job | null) => `${job?.done ?? 0}/${job?.total ?? 0}`;

/** Hay trabajo y todavía no terminó (el backend siempre le pone `finishedAt` al acabar). */
const isRunning = (job?: Job | null) => !!job && !job.finishedAt;

/**
 * Avisa una sola vez cuando un trabajo pasa de corriendo a terminado. Uno que ya estaba
 * terminado al abrir la pestaña (o el resultado viejo que quedó en caché) no avisa de nuevo.
 */
function useOnJobFinished<J extends Job>(job: J | null | undefined, onFinished: (job: J) => void) {
  const wasRunning = useRef(false);
  const onFinishedRef = useRef(onFinished);
  onFinishedRef.current = onFinished;
  useEffect(() => {
    const running = isRunning(job);
    if (wasRunning.current && !running && job) onFinishedRef.current(job);
    wasRunning.current = running;
  }, [job]);
}

/** "Rescanear fotos": vuelve a buscar cada producto en su página del circular, recorta sólo su
 *  foto y la limpia; si no aparece, la genera. Corre en el backend; se consulta cada 3 s. */
export function useRescanPhotos(storeSlug: string, ruling: Ruling) {
  const qc = useQueryClient();
  // Se pregunta al entrar: un rescaneo que quedó corriendo (se cambió de pestaña, lo arrancó
  // otra persona) se sigue viendo. Antes dependía de un `watch` local que se perdía al salir,
  // y el segundo rescaneo de la visita repetía el aviso del primero.
  const status = useQuery({
    queryKey: circularKeys.rescanJob(storeSlug),
    queryFn: () => circularService.rescanPhotosStatus(storeSlug),
    enabled: !!storeSlug,
    staleTime: 30_000,
    refetchInterval: (q) => (isRunning(q.state.data?.job) ? 3000 : false),
  });
  const job = status.data?.job;
  const running = isRunning(job);
  // Las fotos van cayendo una a una: se refresca el catálogo sólo cuando avanzó el contador,
  // no en cada poll de 3 s.
  const done = job?.done ?? 0;
  const seen = useRef(done);
  useEffect(() => {
    if (!running || done === seen.current) return;
    seen.current = done;
    qc.invalidateQueries({ queryKey: circularKeys.catalog(storeSlug) });
  }, [running, done, qc, storeSlug]);
  useOnJobFinished(job, (j) => {
    seen.current = 0;
    qc.invalidateQueries({ queryKey: circularKeys.catalog(storeSlug) });
    qc.invalidateQueries({ queryKey: circularKeys.catalogSummary(storeSlug) });
    if (j.error) toast.error(j.error);
    else
      toast.success(
        `Fotos: ${j.relocated} re-ubicadas en el circular · ${j.generated} generadas${
          j.failed ? ` · ${j.failed} no se pudieron` : ''
        }`,
        { duration: 8000 }
      );
  });

  const start = useMutation({
    mutationFn: async (mode: RescanMode) => {
      if (mode !== 'flyer') return circularService.rescanPhotos(storeSlug, mode);
      // Sólo los productos del flyer/circular vigente (los que lo tienen como origen).
      if (!ruling) throw new Error('No hay flyer ni circular vigente');
      const r = await circularService.getCatalogAdmin(storeSlug, {
        limit: 2000,
        circularId: ruling.id,
        when: 'live',
      });
      const ids = (r.items || []).map((p) => p._id);
      if (!ids.length) throw new Error(`"${ruling.title}" no tiene productos en el catálogo`);
      return circularService.rescanPhotos(storeSlug, 'ids', ids);
    },
    onSuccess: (d) => {
      if (!d.job?.total && d.job?.finishedAt) {
        toast.success('No hay fotos que rescanear');
        return;
      }
      // El trabajo nuevo entra a la caché: desde acá se sigue (y avisa) éste, no el anterior.
      qc.setQueryData(circularKeys.rescanJob(storeSlug), d);
      toast.success('Gauche está rescaneando las fotos… se van actualizando solas');
    },
    onError: (e: any) =>
      toast.error(e?.response?.data?.error || e?.message || 'No se pudo rescanear'),
  });

  return { start, running, progress: progressOf(job) };
}

/** "Completar marca / tamaño": relee el flyer o el circular sólo para los productos a los que
 *  les falta marca o tamaño. Corre en el backend; acá se pregunta cada 3 s hasta que termina. */
export function useFillDetails(storeSlug: string) {
  const qc = useQueryClient();
  const status = useQuery({
    queryKey: circularKeys.detailsJob(storeSlug),
    queryFn: () => circularService.fillDetailsStatus(storeSlug),
    enabled: !!storeSlug,
    staleTime: 30_000,
    refetchInterval: (q) => (isRunning(q.state.data?.job) ? 3000 : false),
  });
  const job = status.data?.job;
  const running = isRunning(job);
  useOnJobFinished(job, (j) => {
    if (j.error) toast.error(j.error);
    else
      toast.success(
        `Marca y tamaño: ${j.updated} de ${j.total} productos completados leyendo "${j.circularTitle}"`,
        { duration: 7000 }
      );
    qc.invalidateQueries({ queryKey: circularKeys.catalog(storeSlug) });
  });

  const start = useMutation({
    mutationFn: (source: SourceKind) => circularService.fillDetails(storeSlug, source),
    onSuccess: (d) => {
      qc.setQueryData(circularKeys.detailsJob(storeSlug), d);
      toast.success('Leyendo el archivo… te aviso cuando termine');
    },
    onError: (e: any) =>
      toast.error(e?.response?.data?.error || 'No se pudo completar marca y tamaño'),
  });

  return { start, running, progress: progressOf(job) };
}
