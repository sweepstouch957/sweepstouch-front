'use client';

/**
 * Pestaña «Próximo»: productos que ya están cargados pero salen en una fecha (vienen de una
 * campaña agendada o de un circular que todavía no arrancó). Se revisan ANTES de que el
 * cliente los vea: una tarjeta por día de salida con sus productos; tocar uno abre su ficha
 * para corregir nombre, precio o foto. Al final, plegado, el comparativo con lo de hoy.
 *
 * Contenedor: única pieza que conoce los hooks de datos; las vistas y diálogos reciben props.
 */
import {
  EmptyBlock,
  PanelCard,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { StoreProduct, UpcomingGroup } from '@/services/circular';
import { textHas } from '@/utils/text';
import { Stack } from '@mui/material';
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import CircularCompare from '../circular-compare';
import { pickTodayAndNext } from '../domain/circulars';
import { useStoreCirculars, useUpcoming } from '../hooks';
import { FoldButton } from '../panelUi';
import { ProductEditorDialog } from '../ProductImageTools';
import type { PanelProps } from '../shared';
import { UpcomingGroupSkeleton } from '../skeletons';
import AddProductDialog from './AddProductDialog';
import AgentsDialog from './AgentsDialog';
import ArtPreviewDialog from './ArtPreviewDialog';
import ConfirmDialog from './ConfirmDialog';
import ProductDetailDialog from './ProductDetailDialog';
import UpcomingGroupCard from './UpcomingGroupCard';
import UpcomingSummary from './UpcomingSummary';
import { useUpcomingActions } from './use-upcoming-actions';
import {
  fmtDay,
  type AgentsOptions,
  type Confirm,
  type EditorTarget,
  type UpcomingBanner,
  type UpcomingPatchFn,
} from './utils';

// Constantes estables: un `?? []` nuevo por render invalidaba el useMemo de abajo.
const EMPTY_GROUPS: UpcomingGroup[] = [];
const EMPTY_BANNERS: UpcomingBanner[] = [];

type Props = Pick<PanelProps, 'storeSlug' | 'storeName'> & { storeId?: string };

export default function UpcomingProductsSection({ storeSlug, storeName }: Props) {
  const [q, setQ] = useState('');
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [editor, setEditor] = useState<EditorTarget | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [agentsFor, setAgentsFor] = useState<UpcomingGroup | null>(null);
  const [addFor, setAddFor] = useState<UpcomingGroup | null>(null);
  // Producto cuya ficha está abierta (por id: así sigue a los datos frescos tras guardar).
  const [detailId, setDetailId] = useState<string | null>(null);
  const [compareOpen, setCompareOpen] = useState(false);

  const upcoming = useUpcoming(storeSlug);
  const { refresh, openEditor, openArt, agents, rephoto, patch, act, add } =
    useUpcomingActions(storeSlug);
  const { mutate: patchMutate } = patch;
  const handlePatch = useCallback<UpcomingPatchFn>(
    (id, body, revert) => patchMutate({ id, body, revert }),
    [patchMutate]
  );
  // `mutate` de React Query es estable: las fichas memoizadas no se repintan por esto.
  const { mutate: editMutate } = openEditor;
  const { mutate: artMutate } = openArt;
  const { mutate: rephotoMutate } = rephoto;

  const groups = upcoming.data?.groups ?? EMPTY_GROUPS;
  const banners = upcoming.data?.banners ?? EMPTY_BANNERS;

  // Banner de cada día (el primero si hubiera dos).
  const bannerByDay = useMemo(() => {
    const m = new Map<string, UpcomingBanner>();
    banners.forEach((b) => !m.has(b.day) && m.set(b.day, b));
    return m;
  }, [banners]);

  const stats = useMemo(() => {
    const all = groups.flatMap((g) => g.items);
    return { total: all.length, nNew: all.filter((p) => p.pending?.isNew).length };
  }, [groups]);

  // La búsqueda filtra en el cliente: diferida para que escribir no espere a la rejilla.
  const needle = useDeferredValue(q.trim().toLowerCase());
  const filtered = useMemo(
    () =>
      needle
        ? groups
            .map((g) => ({
              ...g,
              items: g.items.filter((p) => textHas(p.name, needle)),
            }))
            .filter((g) => g.items.length)
        : groups,
    [groups, needle]
  );

  // La ficha abierta y el grupo del que sale (su arte es el que se recorta al editar). Si el
  // producto ya no espera fecha (se sacó hoy o se quitó), la ficha se cierra sola.
  const detail = useMemo(() => {
    if (!detailId) return null;
    for (const group of groups) {
      const product = group.items.find((p) => p._id === detailId);
      if (product) return { product, group };
    }
    return null;
  }, [groups, detailId]);
  const openDetail = useCallback((p: StoreProduct) => setDetailId(p._id), []);
  const closeDetail = useCallback(() => setDetailId(null), []);

  // El comparativo sólo tiene sentido si hay algo agendado después de lo de hoy.
  const circulars = useStoreCirculars(storeSlug);
  const hasNext = useMemo(
    () => !!pickTodayAndNext([...circulars.flyers, ...circulars.items], Date.now()).next,
    [circulars.flyers, circulars.items]
  );

  const detailGroup = detail?.group;
  const handleEdit = useCallback(
    (product: StoreProduct) => {
      if (detailGroup) editMutate({ product, group: detailGroup }, { onSuccess: setEditor });
    },
    [editMutate, detailGroup]
  );
  const handleOpenArt = useCallback(
    (g: UpcomingGroup) => artMutate(g, { onSuccess: (url) => url && setPreview(url) }),
    [artMutate]
  );
  const handleRephoto = useCallback((p: StoreProduct) => rephotoMutate(p._id), [rephotoMutate]);
  const handlePublishProduct = useCallback(
    (product: StoreProduct) => setConfirm({ kind: 'publish', product }),
    []
  );
  const handleCancelProduct = useCallback(
    (product: StoreProduct) => setConfirm({ kind: 'cancel', product }),
    []
  );
  const handlePublishGroup = useCallback(
    (group: UpcomingGroup) => setConfirm({ kind: 'group', group }),
    []
  );

  const runAgents = (values: AgentsOptions) =>
    agentsFor &&
    agents.mutate({ group: agentsFor, ...values }, { onSuccess: () => setAgentsFor(null) });
  const runConfirm = (c: Confirm) => act.mutate(c, { onSuccess: () => setConfirm(null) });

  const loading = upcoming.isLoading;
  const editingId = openEditor.isPending ? openEditor.variables?.product._id : undefined;
  const rephotoingId = rephoto.isPending ? rephoto.variables : undefined;
  const detailProductId = detail?.product._id;

  return (
    <Stack gap={2}>
      {!loading && stats.total > 0 && (
        <UpcomingSummary
          query={q}
          onQueryChange={setQ}
          total={stats.total}
          nNew={stats.nNew}
          flyerOnly={upcoming.data?.flyerOnly === true}
        />
      )}

      {loading && (
        <>
          <UpcomingGroupSkeleton />
          <UpcomingGroupSkeleton cards={3} />
        </>
      )}

      {!loading && !groups.length && (
        <PanelCard>
          <EmptyBlock
            title="Nada espera fecha"
            hint="Cuando agendes una campaña con arte o subas un circular para más adelante, sus productos aparecen aquí antes de salir."
          />
        </PanelCard>
      )}

      {!!needle && !!groups.length && !filtered.length && (
        <PanelCard>
          <EmptyBlock
            title="Ningún producto coincide"
            hint={`No hay productos por salir que contengan «${q.trim()}».`}
          />
        </PanelCard>
      )}

      {filtered.map((g) => (
        <UpcomingGroupCard
          key={g.key}
          group={g}
          artBusy={openArt.isPending}
          agentsBusy={agents.isPending}
          onOpenProduct={openDetail}
          onPublishGroup={handlePublishGroup}
          onOpenArt={handleOpenArt}
          onOpenAgents={setAgentsFor}
          onAdd={setAddFor}
        />
      ))}

      {hasNext && (
        <>
          <FoldButton
            title="Comparar con lo de hoy"
            hint="Qué entra, qué sale y qué precios cambian cuando llegue lo que sigue."
            open={compareOpen}
            onClick={() => setCompareOpen((o) => !o)}
          />
          {compareOpen && (
            <CircularCompare
              storeSlug={storeSlug}
              storeName={storeName}
            />
          )}
        </>
      )}

      <ProductDetailDialog
        product={detail?.product ?? null}
        busy={!!detailProductId && editingId === detailProductId}
        rephotoing={!!detailProductId && rephotoingId === detailProductId}
        onClose={closeDetail}
        onEdit={handleEdit}
        onRephoto={handleRephoto}
        onPatch={handlePatch}
        onPublish={handlePublishProduct}
        onCancel={handleCancelProduct}
      />

      <ProductEditorDialog
        open={!!editor}
        product={editor?.product ?? null}
        storeSlug={storeSlug}
        // El arte del grupo va al botón que corresponde: antes un flyer de campaña caía en
        // "Recortar circular" y "Recortar flyer" quedaba apagado (Paterson, oct 2026).
        flyerUrl={editor && !editor.fromCampaign ? editor.flyerUrl || undefined : undefined}
        campaignUrl={editor?.fromCampaign ? editor.flyerUrl || undefined : undefined}
        onClose={() => setEditor(null)}
        onSaved={refresh}
      />

      <ArtPreviewDialog
        url={preview}
        onClose={() => setPreview(null)}
      />

      {/* Agregar a mano lo que la lectura no trajo. */}
      {addFor && (
        <AddProductDialog
          dayLabel={fmtDay(addFor.day)}
          pending={add.isPending}
          onClose={() => setAddFor(null)}
          onSubmit={(values) =>
            add.mutate({ group: addFor, values }, { onSuccess: () => setAddFor(null) })
          }
        />
      )}

      {/* Que la IA revise otra vez un flyer que todavía no salió. */}
      {agentsFor && (
        <AgentsDialog
          group={agentsFor}
          pending={agents.isPending}
          onClose={() => setAgentsFor(null)}
          onSubmit={runAgents}
        />
      )}

      <ConfirmDialog
        confirm={confirm}
        pending={act.isPending}
        groupBannerAuto={confirm?.kind === 'group' && !!bannerByDay.get(confirm.group.day)?.auto}
        onClose={() => setConfirm(null)}
        onConfirm={runConfirm}
      />
    </Stack>
  );
}
