'use client';

import {
  kitButton,
  PageHeader,
  PanelCard,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { BulkByImageDialog } from '@/components/application-ui/dialogs/promo/bulk-by-image-dialog';
import { CreateOrEditPromoModal } from '@/components/application-ui/dialogs/promo/promoDialog';
import ConfirmDialog from '@/components/base/confirm-dialog';
import { useSweepstakes } from '@/hooks/fetching/sweepstakes/useSweepstakes';
import type { Promo } from '@/services/promo.service';
import { Button, Stack } from '@mui/material';
import { useState } from 'react';
import { adTitle } from './ad-row-parts';
import { AdStats } from './ad-stats';
import { AdsList } from './ads-list';
import { adStoreLabel } from './constants';
import { PromoFiltersBar } from './promo-filters';
import { PromoPreviewDialog, type PromoPreview } from './promo-preview-dialog';
import { usePromosDashboard } from './use-promos-dashboard';

/**
 * Pantalla Anuncios: las imágenes y videos de todas las tiendas, con sus contadores,
 * el buscador, los filtros y la lista. Sólo arma la pantalla; los datos y las
 * mutaciones viven en `usePromosDashboard`.
 */
export function AdsManagement() {
  const ads = usePromosDashboard();
  const { data: sweepstakes, isLoading: loadingSweepstakes } = useSweepstakes();

  // Diálogo de crear/editar: cerrado, o abierto con el anuncio a editar (sin él, uno nuevo).
  const [editor, setEditor] = useState<{ promo?: Promo } | null>(null);
  // El anuncio se conserva al cerrar para que el texto no parpadee en la salida.
  const [deletion, setDeletion] = useState<{ promo: Promo; open: boolean } | null>(null);
  const [preview, setPreview] = useState<PromoPreview | null>(null);
  // Enlace de la imagen que se va a corregir en todas las tiendas; vacío = diálogo cerrado.
  const [bulkImage, setBulkImage] = useState('');

  const closeDeletion = () => setDeletion((current) => current && { ...current, open: false });
  const confirmDelete = () => {
    if (!deletion) return;
    ads.remove.mutate(deletion.promo._id, { onSettled: closeDeletion });
  };

  return (
    <>
      <Stack gap={2}>
        <PageHeader
          eyebrow="Campañas"
          title="Anuncios"
          description="Las imágenes y videos que se muestran en la tablet, el kiosko y la app de cada tienda, con las fechas en que salen."
          actions={
            <Button
              onClick={() => setEditor({})}
              sx={kitButton.primary}
            >
              Nuevo anuncio
            </Button>
          }
        />

        <AdStats stats={ads.stats} />

        <PanelCard aria-label="Lista de anuncios">
          <PromoFiltersBar
            value={ads.filters}
            onChange={ads.setFilters}
            onBulkByImage={setBulkImage}
            resultCount={ads.isPending || ads.isError ? undefined : ads.total}
          />
          <AdsList
            promos={ads.promos}
            loading={ads.isPending}
            isError={ads.isError}
            hasFilters={ads.hasFilters}
            page={ads.page}
            limit={ads.limit}
            total={ads.total}
            onRetry={() => void ads.retry()}
            onPageChange={ads.setPage}
            onLimitChange={ads.setLimit}
            onEdit={(promo) => setEditor({ promo })}
            onDelete={(promo) => setDeletion({ promo, open: true })}
            onPreview={(url, title) => setPreview({ url, title })}
          />
        </PanelCard>
      </Stack>

      {/* Se monta al abrir: el formulario nace con los valores del anuncio y no arrastra los del anterior. */}
      {editor && (
        <CreateOrEditPromoModal
          onClose={() => setEditor(null)}
          onSubmit={(values) =>
            ads.save.mutateAsync({ values, editing: editor.promo }).then(() => setEditor(null))
          }
          saving={ads.save.isPending}
          sweepstakes={sweepstakes || []}
          loadingSweepstakes={loadingSweepstakes}
          promo={editor.promo}
        />
      )}
      <PromoPreviewDialog
        preview={preview}
        onClose={() => setPreview(null)}
      />
      <BulkByImageDialog
        open={Boolean(bulkImage)}
        imageUrl={bulkImage}
        onClose={() => setBulkImage('')}
        onDone={ads.invalidate}
      />
      <ConfirmDialog
        open={Boolean(deletion?.open)}
        onClose={closeDeletion}
        onConfirm={confirmDelete}
        severity="error"
        title="¿Eliminar este anuncio?"
        description="Se borra y deja de mostrarse de inmediato. No se puede deshacer."
        details={
          deletion && [
            ['Anuncio', adTitle(deletion.promo)],
            ['Tienda', adStoreLabel(deletion.promo)],
          ]
        }
        confirmLabel="Sí, eliminar"
        cancelLabel="No, conservar"
        loading={ads.remove.isPending}
      />
    </>
  );
}
