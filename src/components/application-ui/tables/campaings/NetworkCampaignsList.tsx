'use client';

import ConfirmDialog from '@/components/base/confirm-dialog';
import type { Campaing } from '@/models/campaing';
import { Box, useMediaQuery, type Theme } from '@mui/material';
import { useCallback, useState } from 'react';
import { EmptyBlock, PanelCard } from '../../content-shells/store-managment/panel-kit';
import { editHref, statsHref } from './campaign-constants';
import CampaignCard, { SkeletonCampaignCard } from './CampaignCard';
import { saleLabel, titleOf } from './CampaignRowParts';
import CampaignsFilters from './CampaignsFilters';
import CampaignsPager from './CampaignsPager';
import CampaignsTable from './CampaignsTable';
import { isMixed, MixedSummaryBar, useMixedRcsSummary } from './MixedRcsSummary';
import { useCampaignsExport, useDeleteCampaign } from './use-campaign-actions';
import { DEFAULT_PAGE_SIZE, type CampaignListFilters } from './use-campaigns-list';

interface Props {
  campaigns: Campaing[];
  total: number;
  filters: CampaignListFilters;
  setFilters: (next: CampaignListFilters) => void;
  /** Los filtros cambiaron y la respuesta todavía no llega. */
  isLoading: boolean;
  /** Tarjetas también en pantallas anchas. */
  forceCards?: boolean;
}

/** Tarjetas sueltas sobre el fondo de la página: una por renglón en teléfono, dos en tableta. */
const cardListSx = {
  p: { xs: 1.25, sm: 2 },
  display: 'grid',
  gap: { xs: 1.25, sm: 2 },
  gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))' },
  bgcolor: 'background.default',
} as const;

/**
 * Listado general (todas las tiendas): filtros, tabla en escritorio o tarjetas en teléfono,
 * páginas y la confirmación para eliminar una campaña programada.
 */
export default function NetworkCampaignsList({
  campaigns,
  total,
  filters,
  setFilters,
  isLoading,
  forceCards = false,
}: Props) {
  const isNarrow = useMediaQuery((t: Theme) => t.breakpoints.down('lg'));
  const showCards = forceCards || isNarrow;
  // Resumen RCS de las campañas con tarjetas de esta página (una sola llamada).
  const { summary: rcsSummary, mixedCount } = useMixedRcsSummary(campaigns);

  useCampaignsExport(filters);

  const [toDelete, setToDelete] = useState<Campaing | null>(null);
  const deletion = useDeleteCampaign({ onDeleted: () => setToDelete(null) });
  const { reset: resetDeletion } = deletion;
  const askDelete = useCallback(
    (campaign: Campaing) => {
      // Limpia el error de un intento anterior antes de volver a preguntar.
      resetDeletion();
      setToDelete(campaign);
    },
    [resetDeletion]
  );

  const openStats = useCallback((id: string) => window.open(statsHref(id), '_blank'), []);
  const openEdit = useCallback((id: string) => window.open(editHref(id)), []);

  const isEmpty = !isLoading && campaigns.length === 0;

  return (
    <PanelCard aria-label="Lista de campañas">
      <CampaignsFilters
        filters={filters}
        setFilters={setFilters}
        total={total}
      />

      <MixedSummaryBar
        summary={rcsSummary}
        mixedCount={mixedCount}
        campaigns={campaigns.filter(isMixed)}
        simple
      />

      {isEmpty && (
        <EmptyBlock
          title="No hay campañas que mostrar"
          hint="Cambia el estado, la tienda o las fechas, o crea una con «Nueva campaña»."
        />
      )}

      {!isEmpty && showCards && (
        <Box
          aria-busy={isLoading}
          sx={cardListSx}
        >
          {isLoading
            ? Array.from({ length: 4 }, (_, i) => <SkeletonCampaignCard key={i} />)
            : campaigns.map((campaign) => (
                <CampaignCard
                  key={campaign._id}
                  campaign={campaign}
                  showStore
                  rcs={rcsSummary[campaign._id]}
                  onStats={openStats}
                  onEdit={openEdit}
                  onDelete={askDelete}
                />
              ))}
        </Box>
      )}

      {!isEmpty && !showCards && (
        <CampaignsTable
          campaigns={campaigns}
          isLoading={isLoading}
          rcsSummary={rcsSummary}
          onStats={openStats}
          onEdit={openEdit}
          onDelete={askDelete}
        />
      )}

      {total > 0 && (
        <CampaignsPager
          page={filters.page ?? 1}
          limit={filters.limit ?? DEFAULT_PAGE_SIZE}
          total={total}
          onPageChange={(page) => setFilters({ ...filters, page })}
          onLimitChange={(limit) => setFilters({ ...filters, limit, page: 1 })}
        />
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        severity="error"
        title="¿Eliminar esta campaña programada?"
        description="No se enviará a nadie. Una vez eliminada no se puede recuperar."
        details={
          toDelete
            ? [
                ['Campaña', titleOf(toDelete)],
                ['Tienda', toDelete.store?.name || 'Sin tienda'],
                ['Iba a salir', saleLabel(toDelete.startDate)],
              ]
            : undefined
        }
        confirmLabel={deletion.isPending ? 'Eliminando…' : 'Sí, eliminar'}
        cancelLabel="No, conservar"
        loading={deletion.isPending}
        error={deletion.errorMessage}
        onConfirm={() => toDelete && deletion.mutate(toDelete._id)}
        onClose={() => setToDelete(null)}
      />
    </PanelCard>
  );
}
