import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useStoreById } from '@/hooks/fetching/stores/useStoreById';
import {
  fetchRaspaQrBlob,
  getStoreGenericQr,
  getStoreWelcomeQr,
  getSweepstakeOptinQr,
  upsertStoreGenericQr,
  upsertStoreWelcomeQr,
  upsertSweepstakeOptinQr,
} from '@/services/qr.service';
import { shortLinkService } from '@/services/short-link.service';
import { sweepstakesClient } from '@/services/sweepstakes.service';
import { apiErrorMessage, apiErrorStatus } from '@/utils/api-error';
import { LINKTREE_ORIGIN, OPTIN_ORIGIN, optinUrl } from '@/utils/sweepstouch-urls';

const isNotFound = (err: unknown) => apiErrorStatus(err) === 404;
const retryUnlessNotFound = (failures: number, err: unknown) => !isNotFound(err) && failures < 1;

const qrKeys = {
  generic: (storeId: string) => ['storeQr', storeId] as const,
  welcome: (storeId: string) => ['storeWelcomeQr', storeId] as const,
  /** Misma llave y misma respuesta que `useActiveSweepstake`: comparten caché. */
  sweepstake: (storeId: string) => ['active-sweepstake', storeId] as const,
  sweepstakeQr: (sweepstakeId: string | undefined, storeId: string) =>
    ['sweepstakeQr', sweepstakeId, storeId] as const,
  raspa: (slug: string | undefined) => ['raspaQr', slug] as const,
  shortLink: (slug: string | undefined) => ['linktree-short-link', slug] as const,
};

/** Todos los links y QR de una tienda: lectura, generación y «actualizar todo». */
export function useStoreQrs(storeId: string) {
  const qc = useQueryClient();
  const store = useStoreById(storeId);
  const slug = store.data?.slug || undefined;

  const generic = useQuery({
    queryKey: qrKeys.generic(storeId),
    // 404 = la tienda nunca generó su QR: es «sin generar», no un error.
    queryFn: () =>
      getStoreGenericQr(storeId).catch((err) => {
        if (isNotFound(err)) return null;
        throw err;
      }),
    enabled: Boolean(storeId),
    retry: 1,
  });

  const welcome = useQuery({
    queryKey: qrKeys.welcome(storeId),
    queryFn: () => getStoreWelcomeQr(storeId),
    enabled: Boolean(storeId),
    retry: 1,
  });

  const sweepstake = useQuery({
    queryKey: qrKeys.sweepstake(storeId),
    queryFn: () => sweepstakesClient.getSweepstakeByStoreId(storeId, true),
    enabled: Boolean(storeId),
    retry: retryUnlessNotFound,
  });
  // 404 = la tienda no tiene sorteo activo. Cualquier otro fallo es un error de carga.
  const activeSweepstake = sweepstake.isError ? undefined : sweepstake.data;
  const sweepstakeId = (activeSweepstake?._id || activeSweepstake?.id) as string | undefined;

  const sweepstakeQr = useQuery({
    queryKey: qrKeys.sweepstakeQr(sweepstakeId, storeId),
    queryFn: () => getSweepstakeOptinQr(sweepstakeId as string, storeId),
    enabled: Boolean(sweepstakeId && storeId),
    retry: 1,
  });

  const raspa = useQuery({
    queryKey: qrKeys.raspa(slug),
    queryFn: async () => URL.createObjectURL(await fetchRaspaQrBlob(slug as string)),
    enabled: Boolean(slug),
    retry: false,
    staleTime: Infinity,
  });
  const raspaNotActive = raspa.isError && isNotFound(raspa.error);

  // El link corto permanente del linktree (`swtrcs.com/s/XXXXXX`): se crea solo la
  // primera vez que se pide y no cambia nunca más.
  const linktree = useQuery({
    queryKey: qrKeys.shortLink(slug),
    queryFn: () => shortLinkService.forStore(slug as string),
    enabled: Boolean(slug),
    staleTime: Infinity,
    retry: false,
  });

  const onGenerateError = (err: unknown) =>
    toast.error(apiErrorMessage(err, 'No se pudo generar el QR. Intenta de nuevo.'));

  const generateStore = useMutation({
    mutationFn: () => upsertStoreGenericQr(storeId),
    onSuccess: () => {
      toast.success('QR de registro generado');
      return qc.invalidateQueries({ queryKey: qrKeys.generic(storeId) });
    },
    onError: onGenerateError,
  });

  const generateWelcome = useMutation({
    mutationFn: () => upsertStoreWelcomeQr(storeId),
    onSuccess: (doc) => {
      qc.setQueryData(qrKeys.welcome(storeId), doc);
      toast.success('QR de la postal generado');
    },
    onError: onGenerateError,
  });

  const generateSweepstake = useMutation({
    mutationFn: () => upsertSweepstakeOptinQr(sweepstakeId as string, storeId),
    onSuccess: () => {
      toast.success('QR del sorteo generado');
      return qc.invalidateQueries({ queryKey: qrKeys.sweepstakeQr(sweepstakeId, storeId) });
    },
    onError: onGenerateError,
  });

  const isRefreshing =
    store.isFetching || generic.isFetching || welcome.isFetching || sweepstake.isFetching ||
    sweepstakeQr.isFetching || raspa.isFetching || linktree.isFetching;

  /** Vuelve a pedir todo lo que se ve en la pantalla, incluidos Raspa, el link corto y la tienda. */
  const refreshAll = () => {
    const keys = [
      ['store', storeId],
      qrKeys.generic(storeId),
      qrKeys.welcome(storeId),
      qrKeys.sweepstake(storeId),
      qrKeys.sweepstakeQr(sweepstakeId, storeId),
      qrKeys.raspa(slug),
      qrKeys.shortLink(slug),
    ];
    keys.forEach((queryKey) => qc.invalidateQueries({ queryKey }));
  };

  const outdated = (docSlug?: string) => Boolean(slug && docSlug && docSlug !== slug);

  return {
    slug,
    storeLoading: store.isLoading,
    generic: {
      doc: generic.data ?? null,
      loading: generic.isLoading,
      error: generic.isError,
      expectedLink: optinUrl(slug) || undefined,
      outdated: outdated(generic.data?.slug),
    },
    welcome: {
      doc: welcome.data ?? null,
      loading: welcome.isLoading || store.isLoading,
      error: welcome.isError || store.isError,
      expectedLink: slug ? `${OPTIN_ORIGIN}/w?slug=${encodeURIComponent(slug)}` : undefined,
      outdated: outdated(welcome.data?.slug),
    },
    sweepstake: {
      id: sweepstakeId,
      name: activeSweepstake?.name as string | undefined,
      loading: sweepstake.isLoading,
      /** Falló la carga (no es «sin sorteo»): se ofrece reintentar. */
      error: sweepstake.isError && !isNotFound(sweepstake.error),
      retry: () => sweepstake.refetch(),
    },
    sweepstakeQr: {
      doc: sweepstakeQr.data?.data ?? null,
      loading: sweepstakeQr.isLoading,
      error: sweepstakeQr.isError,
      expectedLink: sweepstakeQr.data?.fallbackLink,
    },
    raspa: {
      image: raspaNotActive ? undefined : raspa.data,
      loading: raspa.isLoading || store.isLoading,
      notActive: raspaNotActive,
      error: raspa.isError && !raspaNotActive,
      link: slug ? `${LINKTREE_ORIGIN}/raspa-y-gana?slug=${encodeURIComponent(slug)}` : undefined,
    },
    linktree: {
      data: linktree.data,
      loading: linktree.isLoading || store.isLoading,
      error: linktree.isError || store.isError,
      retry: () => (store.isError ? store.refetch() : linktree.refetch()),
    },
    generate: { store: generateStore, welcome: generateWelcome, sweepstake: generateSweepstake },
    refreshAll,
    isRefreshing,
  };
}
