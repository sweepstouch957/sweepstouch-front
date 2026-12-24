'use client';

/**
 * Mutaciones de la pestaña Próximos. Los toasts viven acá; cerrar diálogos o abrir el editor
 * lo decide el contenedor con el `onSuccess` de cada llamada.
 */
import { circularService, type StoreProduct, type UpcomingGroup } from '@/services/circular';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { errMsg } from '../domain/errors';
import { useRefreshStoreData } from '../hooks';
import {
  type AgentsOptions,
  type Confirm,
  type EditorTarget,
  type NewUpcomingProduct,
  type UpcomingPatch,
} from './utils';

// Imagen para recortar: la del arte/circular del que salió ESTE producto (no el vigente).
// Si es PDF se pide la portada renderizada (queda cacheada en el servidor).
async function flyerFor(g: UpcomingGroup) {
  if (!g.circular) return '';
  if (g.circular.flyerUrl) return g.circular.flyerUrl;
  if (!g.circular.hasFile) return '';
  return (
    (await circularService.getPreviewImage(g.circular._id).catch(() => ({ url: '' }))).url || ''
  );
}

export function useUpcomingActions(storeSlug: string) {
  const refresh = useRefreshStoreData(storeSlug);

  const openEditor = useMutation({
    mutationFn: async ({
      product,
      group,
    }: {
      product: StoreProduct;
      group: UpcomingGroup;
    }): Promise<EditorTarget> => ({
      product,
      flyerUrl: await flyerFor(group),
      fromCampaign: !!group.circular?.fromCampaign,
    }),
  });

  const openArt = useMutation({
    mutationFn: flyerFor,
    onSuccess: (url) => {
      if (!url) toast('No hay imagen del flyer para mostrar');
    },
  });

  // "Poner a los agentes a trabajar" sobre un flyer que todavía no salió: Vanessa audita el
  // circular contra el arte y, si se pide, Gauche rehace las fotos de sus productos (mode ids).
  const agents = useMutation({
    mutationFn: async ({ group, photos, missing }: AgentsOptions & { group: UpcomingGroup }) => {
      const id = group.circular?._id;
      let added = 0;
      if (id && missing) added = (await circularService.addMissingProducts(id)).added || 0;
      if (id) await circularService.runAudit(id);
      if (photos && group.items.length) {
        await circularService.rescanPhotos(
          storeSlug,
          'ids',
          group.items.map((p) => p._id)
        );
      }
      return { added };
    },
    onSuccess: (d, v) => {
      refresh();
      toast.success(
        [
          v.missing ? `La IA sumó ${d.added} productos que faltaban.` : '',
          'Está comparando precios y nombres con el flyer.',
          v.photos ? `Rehace ${v.group.items.length} fotos.` : '',
          'Lo dudoso queda en Ajustes → «Avanzado · agentes de IA».',
        ]
          .filter(Boolean)
          .join(' '),
        { duration: 9000 }
      );
    },
    onError: (e) => toast.error(errMsg(e, 'La IA no pudo empezar la revisión')),
  });

  // Una sola foto: Gauche la busca de nuevo en su página (≈ 1 min) y la card se actualiza.
  const rephoto = useMutation({
    mutationFn: (id: string) => circularService.rescanProductPhoto(id),
    onSuccess: (d) => {
      toast.success(d.relocated ? 'Foto rehecha desde el flyer' : 'Foto generada');
      refresh();
    },
    onError: (e) => toast.error(errMsg(e, 'No se pudo rehacer la foto')),
  });

  // Nombre, marca y tamaño editables en la card: lo corregido a mano queda protegido de relecturas.
  const patch = useMutation({
    mutationFn: ({ id, body }: { id: string; body: UpcomingPatch; revert?: () => void }) =>
      // Precio y regular de un próximo viven en `pending` (lo que VA a salir): si se
      // guardaran en el precio de hoy, el día de la fecha el pendiente los pisaría.
      {
        const { price, originalPrice, ...rest } = body;
        const jobs: Promise<unknown>[] = [];
        // forPending: si la ficha ya existe, se corrige lo que VIENE y no el producto de hoy.
        if (Object.keys(rest).length)
          jobs.push(circularService.updateStoreProduct(id, { ...rest, forPending: true }));
        if (price !== undefined || originalPrice !== undefined) {
          jobs.push(
            circularService.updatePending(id, {
              ...(price !== undefined ? { price } : {}),
              ...(originalPrice !== undefined ? { originalPrice } : {}),
            })
          );
        }
        return Promise.all(jobs);
      },
    onSuccess: () => {
      toast.success('Guardado', { id: 'upcoming-saved', duration: 1500 });
      refresh();
    },
    onError: (e, { revert }) => {
      // No se guardó: la card vuelve a mostrar lo que tiene el servidor.
      revert?.();
      toast.error(errMsg(e, 'No se pudo guardar'));
    },
  });

  // Agregar a mano lo que la lectura del flyer no trajo: sale con el resto del grupo.
  const add = useMutation({
    mutationFn: ({ group, values }: { group: UpcomingGroup; values: NewUpcomingProduct }) =>
      circularService.addUpcomingProduct(storeSlug, {
        from: group.from,
        ...(group.circular ? { circularId: group.circular._id } : {}),
        ...values,
      }),
    onSuccess: () => {
      toast.success('Producto agregado: sale con los demás en su fecha');
      refresh();
    },
    onError: (e) => toast.error(errMsg(e, 'No se pudo agregar el producto')),
  });

  /** Publicar ya (grupo o producto) o que no salga. */
  const act = useMutation({
    mutationFn: async (c: Confirm) => {
      if (c.kind === 'group') {
        return circularService.publishUpcomingNow(storeSlug, {
          day: c.group.day,
          ...(c.group.circular ? { circularId: c.group.circular._id } : {}),
        });
      }
      if (c.kind === 'publish') return circularService.publishPendingNow(c.product._id);
      return circularService.cancelPending(c.product._id);
    },
    onSuccess: (_d, c) => {
      toast.success(
        c.kind === 'cancel'
          ? c.product.pending?.isNew
            ? 'Producto quitado: no va a salir'
            : 'Cambio de precio descartado: queda el precio de hoy'
          : 'Listo: ya se ve en las listas de los clientes'
      );
      refresh();
    },
    onError: (e) => toast.error(errMsg(e, 'No se pudo completar')),
  });

  return { refresh, openEditor, openArt, agents, rephoto, patch, act, add };
}
