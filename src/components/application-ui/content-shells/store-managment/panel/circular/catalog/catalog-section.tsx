'use client';

/** Pestaña «Hoy»: los productos de la tienda (lo que ve el cliente en su lista), con el
 *  aviso de lo que la IA encontró distinto al flyer arriba y la tabla del diseño debajo.
 *  Contenedor: es el único que conoce los hooks de datos; lo demás recibe datos y callbacks. */
import type { StoreProduct } from '@/services/circular';
import type { DropResult } from '@hello-pangea/dnd';
import { Box, LinearProgress, Stack, Typography } from '@mui/material';
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { PanelCard } from '../../../panel-kit';
import { useProductReview, useReviewActions } from '../agents/use-product-review';
import { buildUpcomingSummary, isGeneratingImage, missingRegularOf } from '../domain/catalog';
import { useCatalogSummary } from '../hooks';
import type { MoreMenuItem } from '../panelUi';
import { PasteReplaceDialog, ProductEditorDialog } from '../ProductImageTools';
import { ImagePreviewDialog } from '../shared';
import { CatalogRowsSkeleton } from '../skeletons';
import { CatalogNotices } from './catalog-notices';
import { applyCatalogOrder, moveCatalogItem } from './catalog-order';
import { CatalogTable } from './catalog-table';
import { CatalogToolbar } from './catalog-toolbar';
import { ClearCatalogDialog } from './clear-catalog-dialog';
import { ConfirmShowDialog } from './confirm-show-dialog';
import { PAGE_SIZE, PASTE_HINT, type CatalogShow, type PatchFn } from './constants';
import { DeleteProductDialog } from './delete-product-dialog';
import { FillDetailsDialog } from './fill-details-dialog';
import { RescanPhotosDialog } from './rescan-photos-dialog';
import { ReviewNotice } from './review-notice';
import { SyncVisibilityDialog } from './sync-visibility-dialog';
import {
  useCatalogPage,
  useCategoryOptions,
  useEditorSources,
  useReviewCount,
} from './use-catalog-data';
import { useFillDetails, useRescanPhotos } from './use-catalog-jobs';
import {
  useCleanImages,
  useClearCatalog,
  useFillRegulars,
  useProductPatches,
  useRefreshCatalog,
  useRemoveProduct,
  useSaveOrder,
  useSyncVisibility,
} from './use-catalog-mutations';
import { useRowPaste } from './use-row-paste';
import { plural } from './utils';

type Dialog = 'clear' | 'sync' | 'rescan' | 'details' | null;

// Filtros que muestran sólo un pedazo de lo que el cliente NO ve en ese orden: ordenar ahí
// guardaría posiciones 0, 1, 2… y esos productos saltarían arriba de la lista.
const NO_REORDER: ReadonlySet<CatalogShow> = new Set(['hidden', 'pending', 'review']);

export default function CatalogSection({
  storeSlug,
  onOpenAgents,
}: {
  storeSlug: string;
  /** Ir a «Avanzado · agentes de IA» (desde el aviso de lo que la IA encontró distinto). */
  onOpenAgents?: () => void;
}) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  // Abre en «Visibles»: lo que el cliente ve hoy. El catálogo entero (cientos de productos
  // viejos) confundía a quien valida; «Todo» sigue a un clic.
  const [chosenShow, setShow] = useState<CatalogShow | null>(null);
  const deferredSearch = useDeferredValue(search);
  const summary = useCatalogSummary(storeSlug).data;
  const ruling = summary?.ruling ?? null;
  // Al buscar sin haber elegido filtro (o desde uno de "lo de hoy") se busca en TODO: así
  // aparece también lo que no sale.
  const searching = !!deferredSearch.trim();
  const show: CatalogShow =
    searching && (!chosenShow || chosenShow === 'current' || chosenShow === 'ruling')
      ? 'all'
      : chosenShow ?? 'visible';
  const catalog = useCatalogPage(storeSlug, page, deferredSearch, show, ruling?.id);
  const reviewCount = useReviewCount(storeSlug);
  // Lo que la IA cotejó contra el flyer y dejó para decidir.
  const review = useProductReview(storeSlug);
  const reviewActions = useReviewActions(storeSlug);
  // Prender un producto a mano pide confirmación; apagarlo es inmediato.
  const [toShow, setToShow] = useState<StoreProduct | null>(null);
  const categoryOptions = useCategoryOptions(storeSlug);
  const cleaning = !!catalog.data?.cleaning;

  // Un solo diálogo de acción abierto a la vez.
  const [dialog, setDialog] = useState<Dialog>(null);
  const closeDialog = useCallback(() => setDialog(null), []);
  // Imagen abierta en grande (para revisar recorte, calidad y que no tenga fondo)
  const [imgPreview, setImgPreview] = useState<{ url: string; title: string } | null>(null);
  const [toDelete, setToDelete] = useState<StoreProduct | null>(null);
  // Alta y edición con herramientas de imagen (pegar, subir, recortar del circular,
  // quitar fondo, generar con IA). `product: null` = producto nuevo.
  const [editor, setEditor] = useState<{ open: boolean; product: StoreProduct | null }>({
    open: false,
    product: null,
  });

  const { onPatch: patchNow, onPatchPending, onCategory } = useProductPatches(storeSlug);
  const onPatch = useCallback<PatchFn>(
    (id, body, revert) => {
      if (body.visibleInRcs === true && Object.keys(body).length === 1) {
        const p = (catalog.data?.items ?? []).find((x) => x._id === id);
        if (p) return setToShow(p);
      }
      patchNow(id, body, revert);
    },
    [patchNow, catalog.data]
  );
  const saveOrder = useSaveOrder();
  const removeProduct = useRemoveProduct(storeSlug);
  const cleanImages = useCleanImages(storeSlug);
  const clearAll = useClearCatalog(storeSlug);
  const syncVisibility = useSyncVisibility(storeSlug);
  const fillAll = useFillRegulars(storeSlug);

  const rescan = useRescanPhotos(storeSlug, ruling);
  const details = useFillDetails(storeSlug);

  const { flyerUrl, campaignUrl } = useEditorSources(storeSlug, editor.open);
  const { pasted, onActivate, clear: clearPasted } = useRowPaste(editor.open);

  // La búsqueda ya viene filtrada del servidor.
  const items = useMemo(
    () =>
      applyCatalogOrder(
        catalog.data?.items ?? [],
        saveOrder.pendingOrder?.store === storeSlug ? saveOrder.pendingOrder.ids : []
      ),
    [catalog.data, saveOrder.pendingOrder, storeSlug]
  );
  const total = catalog.data?.total ?? items.length;
  const pages = catalog.data?.pages ?? 1;
  const upcoming = useMemo(() => buildUpcomingSummary(items), [items]);
  const missingRegular = useMemo(() => missingRegularOf(catalog.data?.items ?? []), [catalog.data]);
  const generatingCount = cleaning ? items.filter((p) => isGeneratingImage(p, true)).length : 0;

  const onEdit = useCallback((p: StoreProduct) => setEditor({ open: true, product: p }), []);
  const onPreviewImage = useCallback(
    (p: StoreProduct) => setImgPreview({ url: p.imageUrl as string, title: p.name }),
    []
  );
  const refreshCatalog = useRefreshCatalog(storeSlug);

  // El orden se guarda como posición dentro de la página: con una búsqueda o un filtro
  // parcial lo arrastrado pisaría las posiciones del resto del catálogo.
  const dragHint = saveOrder.isPending
    ? 'Guardando orden…'
    : searching
      ? 'Borra la búsqueda para cambiar el orden'
      : NO_REORDER.has(show)
        ? 'Para ordenar usa «Visibles»'
        : '';

  const handleDragEnd = ({ source, destination }: DropResult) => {
    if (!destination || destination.index === source.index || dragHint) return;
    const ids = items.map((p) => p._id);
    saveOrder.mutate({
      store: storeSlug,
      ids: moveCatalogItem(ids, ids, source.index, destination.index),
      offset: (page - 1) * PAGE_SIZE,
    });
  };

  const menu: MoreMenuItem[] = [
    {
      label: syncVisibility.isPending
        ? 'Sincronizando…'
        : reviewCount
          ? `Sincronizar lista · ${reviewCount} por revisar`
          : 'Sincronizar lista',
      hint: 'Deja a la vista sólo los productos del flyer o circular que manda hoy y oculta el resto. Úsalo si la lista quedó con productos de más o de menos. Pide confirmar que revisaste.',
      disabled: syncVisibility.isPending,
      onClick: () => setDialog('sync'),
    },
    ...(missingRegular.length
      ? [
          {
            label: fillAll.isPending
              ? 'Calculando…'
              : `Completar ${missingRegular.length} ${plural(
                  missingRegular.length,
                  'precio regular',
                  'precios regulares'
                )} (+25%)`,
            hint: 'A los productos de esta página que no tienen precio regular se les pone la oferta más 25%.',
            disabled: fillAll.isPending,
            onClick: () => fillAll.mutate(missingRegular),
          },
        ]
      : []),
    {
      label: details.running
        ? `Completando marca / tamaño… ${details.progress}`
        : 'Completar marca / tamaño',
      hint: 'Vuelve a leer el flyer o el circular sólo para los productos sin marca o sin tamaño. No cambia lo que ya está escrito.',
      disabled: details.running,
      onClick: () => setDialog('details'),
    },
    {
      label: cleanImages.isPending ? 'Empezando…' : 'Limpiar fotos con IA',
      hint: 'Deja sólo el producto, sin letras ni precios y sin fondo. A los que no tienen foto se les crea una.',
      disabled: cleanImages.isPending,
      onClick: () => cleanImages.mutate(),
    },
    {
      label: rescan.running ? `Buscando fotos… ${rescan.progress}` : 'Volver a buscar las fotos',
      hint: 'Busca cada producto en su página del circular, recorta su foto y comprueba que sea él.',
      disabled: rescan.running,
      onClick: () => setDialog('rescan'),
    },
    {
      label: 'Borrar todos los productos',
      hint: 'Para volver a leer el circular desde cero si quedó mal. Pide confirmación.',
      disabled: clearAll.isPending,
      danger: true,
      onClick: () => setDialog('clear'),
    },
  ];

  return (
    <Stack gap={2}>
      <ReviewNotice
        items={review.data?.open ?? []}
        onApply={reviewActions.apply.mutate}
        onIgnore={reviewActions.ignore.mutate}
        onOpenAgents={onOpenAgents}
      />

      <PanelCard>
        <CatalogToolbar
          search={search}
          onSearch={(v) => {
            setSearch(v);
            setPage(1);
          }}
          show={show}
          onShow={(v) => {
            setShow(v);
            setPage(1);
          }}
          reviewCount={reviewCount}
          hasRuling={!!ruling}
          onAdd={() => setEditor({ open: true, product: null })}
          menu={menu}
        />
        {(upcoming.length > 0 || cleaning) && (
          <Box sx={{ px: 2, pt: 1.5 }}>
            <CatalogNotices
              upcoming={upcoming}
              cleaning={cleaning}
              generatingCount={generatingCount}
            />
          </Box>
        )}

        <Box sx={{ height: 4 }}>
          {saveOrder.isPending && <LinearProgress aria-label="Guardando orden de productos" />}
        </Box>
        {catalog.isLoading ? (
          <Box sx={{ px: 1 }}>
            <CatalogRowsSkeleton />
          </Box>
        ) : (
          <CatalogTable
            storeSlug={storeSlug}
            items={items}
            cleaning={cleaning}
            dragDisabled={!!dragHint}
            dragHint={dragHint}
            onDragEnd={handleDragEnd}
            empty={
              searching
                ? {
                    title: 'Nada coincide con la búsqueda.',
                    hint: 'Prueba con otro nombre o marca.',
                  }
                : show === 'visible' || show === 'current' || show === 'ruling'
                  ? {
                      title: 'Hoy el cliente no ve productos.',
                      hint: 'Lo de flyers vencidos no se muestra: búscalo arriba o elige «Todo». Si falta el flyer que viene, sube el circular en «Subir».',
                    }
                  : {
                      title: 'No hay productos aquí.',
                      hint: 'Sube un circular en «Subir» o usa «Agregar producto».',
                    }
            }
            page={page}
            pages={pages}
            total={total}
            fetching={catalog.isFetching}
            onPage={(p) => {
              setPage(p);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            categoryOptions={categoryOptions}
            onActivate={onActivate}
            onPatch={onPatch}
            onPatchPending={onPatchPending}
            onCategory={onCategory}
            onEdit={onEdit}
            onPreviewImage={onPreviewImage}
            onDelete={setToDelete}
          />
        )}
        {/* Una línea de ayuda al pie; en el teléfono no va (la guía está en «Cómo se hace»). */}
        <Typography
          sx={{
            display: { xs: 'none', sm: 'block' },
            px: 2.25,
            py: 1.25,
            borderTop: '1px solid',
            borderColor: 'divider',
            fontSize: 12.5,
            color: 'text.secondary',
          }}
        >
          Toca un dato para corregirlo: se guarda al salir del campo. {PASTE_HINT}
        </Typography>
      </PanelCard>

      <ImagePreviewDialog
        key={imgPreview?.url || 'none'}
        url={imgPreview?.url ?? null}
        title={imgPreview?.title}
        onClose={() => setImgPreview(null)}
      />
      <ClearCatalogDialog
        open={dialog === 'clear'}
        count={summary?.total}
        busy={clearAll.isPending}
        onClose={closeDialog}
        onConfirm={(circulars) => clearAll.mutate(circulars, { onSuccess: closeDialog })}
      />
      <ConfirmShowDialog
        product={toShow}
        onClose={() => setToShow(null)}
        onConfirm={(p) => patchNow(p._id, { visibleInRcs: true })}
      />
      <SyncVisibilityDialog
        open={dialog === 'sync'}
        busy={syncVisibility.isPending}
        pendingReview={reviewCount}
        ruling={ruling}
        visibleNow={summary?.visible}
        onClose={closeDialog}
        onSync={(only) => syncVisibility.mutate(only, { onSuccess: closeDialog })}
      />
      <RescanPhotosDialog
        open={dialog === 'rescan'}
        busy={rescan.start.isPending}
        ruling={ruling}
        onClose={closeDialog}
        onRescan={(mode) => rescan.start.mutate(mode, { onSuccess: closeDialog })}
      />
      <FillDetailsDialog
        open={dialog === 'details'}
        busy={details.start.isPending}
        onClose={closeDialog}
        onFill={(source) => details.start.mutate(source, { onSuccess: closeDialog })}
      />
      <DeleteProductDialog
        product={toDelete}
        busy={removeProduct.isPending}
        onClose={() => setToDelete(null)}
        onConfirm={(p) => removeProduct.mutate(p._id)}
      />
      <ProductEditorDialog
        open={editor.open}
        product={editor.product}
        storeSlug={storeSlug}
        flyerUrl={flyerUrl}
        campaignUrl={campaignUrl}
        onClose={() => setEditor((s) => ({ ...s, open: false }))}
        onSaved={refreshCatalog}
      />
      <PasteReplaceDialog
        file={pasted?.file ?? null}
        product={pasted?.product ?? null}
        onClose={clearPasted}
        onDone={refreshCatalog}
      />
    </Stack>
  );
}
