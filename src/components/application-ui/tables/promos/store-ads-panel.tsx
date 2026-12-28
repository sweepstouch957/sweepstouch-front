'use client';

import ConfirmDialog from '@/components/base/confirm-dialog';
import DataState from '@/components/base/data-state';
import { RouterLink } from '@/components/base/router-link';
import { usePromos } from '@/hooks/fetching/promos/usePromos';
import { useSweepstakes } from '@/hooks/fetching/sweepstakes/useSweepstakes';
import type { Promo } from '@/services/promo.service';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import { Box, Button, Skeleton, Stack, TablePagination, Typography } from '@mui/material';
import { useState } from 'react';
import {
  EmptyBlock,
  kitButton,
  PanelCard,
} from '../../content-shells/store-managment/panel-kit';
import { SectionActions } from '../../content-shells/store-managment/SectionFrame';
import { CreateOrEditPromoModal } from '../../dialogs/promo/promoDialog';
import { PromoPreviewDialog, type PromoPreview } from './promo-preview-dialog';
import { StoreAdRow } from './store-ad-row';
import { StoreAdsFilters, type AdTab } from './store-ads-filters';
import { usePromosDashboard } from './use-promos-dashboard';

/** La sección abre en «Activos»: lo que la tienda está mostrando hoy. */
const FIRST_TAB = { status: 'in_progress' } as const;

/** "3 anuncios rotando", en singular y en cero también. */
export function rotatingLabel(count: number): string {
  if (count === 0) return 'Ningún anuncio rotando';
  return count === 1 ? '1 anuncio rotando' : `${count} anuncios rotando`;
}

/** Lo que la tablet muestra ahora mismo, con el atajo para verla. */
function NowOnTablet({ storeId }: { storeId: string }) {
  // La tablet pide justo esto: los anuncios de tablet de la tienda que están corriendo.
  const { data } = usePromos({ page: 1, limit: 1, storeId, type: 'tablet', status: 'in_progress' });

  return (
    <PanelCard
      aria-label="Ahora en la tablet"
      sx={{
        px: 2.25,
        py: 1.75,
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 1.5,
      }}
    >
      <Box sx={{ flex: '1 1 260px', minWidth: 0 }}>
        <Typography
          sx={{
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            color: 'primary.main',
          }}
        >
          Ahora en la tablet
        </Typography>
        <Typography sx={{ mt: 0.25, fontSize: 15, fontWeight: 700, minHeight: 22 }}>
          {data ? rotatingLabel(data.meta.total) : <Skeleton width={150} />}
        </Typography>
      </Box>
      <Button
        component={RouterLink}
        href="?tag=equipment"
        sx={kitButton.outline}
      >
        Ver la tablet en vivo
      </Button>
    </PanelCard>
  );
}

const ListSkeleton = () => (
  <PanelCard aria-busy="true">
    {[0, 1, 2].map((i) => (
      <Box
        key={i}
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          px: 2.25,
          py: 1.25,
          borderTop: i ? '1px solid' : 0,
          borderColor: 'divider',
        }}
      >
        <Skeleton
          variant="rounded"
          width={64}
          height={48}
        />
        <Box sx={{ flex: 1 }}>
          <Skeleton width="40%" />
          <Skeleton width="60%" />
        </Box>
      </Box>
    ))}
  </PanelCard>
);

/**
 * Sección «Publicidad» del panel de tienda: los anuncios (imagen o video) que
 * rotan en la tablet, el kiosko y la app. Sólo arma la pantalla; los datos y
 * las mutaciones viven en `usePromosDashboard`.
 */
export function StoreAdsPanel({ storeId }: { storeId: string }) {
  const ads = usePromosDashboard(storeId, FIRST_TAB);
  const { data: sweepstakes, isLoading: loadingSweepstakes } = useSweepstakes();

  // Diálogo de crear/editar: cerrado, o abierto con el anuncio a editar (sin él, uno nuevo).
  const [editor, setEditor] = useState<{ promo?: Promo } | null>(null);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [preview, setPreview] = useState<PromoPreview | null>(null);

  const counts: Record<AdTab, number> | undefined = ads.stats.loading
    ? undefined
    : {
        in_progress: ads.stats.active,
        pending: ads.stats.pending,
        completed: ads.stats.completed,
      };
  // Sin búsqueda ni filtros y con la tienda en cero: no es "nada coincide", es "aún no hay".
  const narrowed = Boolean(ads.filters.q || ads.filters.type || ads.filters.category || ads.filters.imageUrl);
  const noAdsYet = !narrowed && !ads.stats.loading && ads.stats.total === 0;

  const confirmDelete = () => {
    if (!pendingDelete) return;
    ads.remove.mutate(pendingDelete, { onSettled: () => setPendingDelete(null) });
  };

  return (
    <Stack gap={2}>
      <SectionActions>
        <Button
          onClick={() => setEditor({})}
          startIcon={<AddRoundedIcon />}
          sx={kitButton.primary}
        >
          Nuevo anuncio
        </Button>
      </SectionActions>

      <NowOnTablet storeId={storeId} />

      <StoreAdsFilters
        value={ads.filters}
        onChange={ads.setFilters}
        counts={counts}
      />

      {ads.isPending ? (
        <ListSkeleton />
      ) : ads.isError ? (
        <PanelCard>
          <DataState
            error
            onRetry={() => ads.retry()}
          >
            {null}
          </DataState>
        </PanelCard>
      ) : ads.promos.length === 0 ? (
        <PanelCard>
          {noAdsYet ? (
            <EmptyBlock
              title="Todavía no hay anuncios"
              hint="Crea el primero con «Nuevo anuncio»."
            />
          ) : (
            <EmptyBlock
              title="No hay anuncios con ese filtro"
              hint="Cambia la pestaña o borra la búsqueda."
            />
          )}
        </PanelCard>
      ) : (
        <PanelCard>
          <Box
            component="ul"
            aria-label="Anuncios"
            sx={{ m: 0, p: 0, listStyle: 'none' }}
          >
            {ads.promos.map((promo) => (
              <StoreAdRow
                key={promo._id}
                promo={promo}
                onEdit={(item) => setEditor({ promo: item })}
                onDelete={setPendingDelete}
                onPreview={(url, title) => setPreview({ url, title })}
              />
            ))}
          </Box>
          {/* Con pocos anuncios la paginación sólo estorba. */}
          {ads.total > 5 && (
            <TablePagination
              component="div"
              count={ads.total}
              page={ads.page - 1}
              onPageChange={(_, page) => ads.setPage(page + 1)}
              rowsPerPage={ads.limit}
              onRowsPerPageChange={(e) => ads.setLimit(parseInt(e.target.value, 10))}
              rowsPerPageOptions={[5, 10, 15, 20]}
              labelRowsPerPage="Por página"
              labelDisplayedRows={({ from, to, count }) => `${from}–${to} de ${count}`}
              sx={{ borderTop: '1px solid', borderColor: 'divider' }}
            />
          )}
        </PanelCard>
      )}

      <Typography sx={{ fontSize: 12.5, color: 'text.secondary', lineHeight: 1.5 }}>
        Un anuncio nuevo dura 7 días si no cambias la fecha de fin. Los anuncios «de sorteo» vienen
        del sorteo activo: aquí sólo cambias el de esta tienda.
      </Typography>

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
          storeId={storeId}
          promo={editor.promo}
        />
      )}
      <PromoPreviewDialog
        preview={preview}
        onClose={() => setPreview(null)}
      />
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
        severity="error"
        title="¿Eliminar este anuncio?"
        description="Deja de mostrarse de inmediato."
        confirmLabel="Eliminar"
        loading={ads.remove.isPending}
      />
    </Stack>
  );
}
