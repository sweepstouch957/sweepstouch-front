'use client';

import ConfirmDialog from '@/components/base/confirm-dialog';
import type { Campaing } from '@/models/campaing';
import { Box, Card, TablePagination, Typography, useMediaQuery, useTheme } from '@mui/material';
import { useCallback, useState } from 'react';
import type { FC } from 'react';
import { EmptyBlock, PanelCard } from '../../content-shells/store-managment/panel-kit';
import { editHref, nyStart, statsHref } from './campaign-constants';
import CampaignCard, { SkeletonCampaignCard } from './CampaignCard';
import CampaignsFilters from './CampaignsFilters';
import CampaignsTable from './CampaignsTable';
import { isMixed, MixedSummaryBar, useMixedRcsSummary } from './MixedRcsSummary';
import StoreCampaignsTable from './StoreCampaignsTable';
import StoreCampaignsToolbar from './StoreCampaignsToolbar';
import { useCampaignsExport, useDeleteCampaign } from './use-campaign-actions';

interface ResultsProps {
  campaigns: Campaing[];
  filters: any;
  setFilters: (filters: any) => void;
  total: number;
  isLoading: boolean;
  storeId?: string;
  forceCards?: boolean;
  /** Panel de una tienda: campañas por estado, para el número de cada pestaña. */
  counts?: Record<string, number>;
  /** Panel de una tienda: la campaña que se puede repetir y cómo. */
  duplicableId?: string;
  onDuplicate?: () => void;
}

/**
 * Listado de campañas. En la red: filtros, tarjetas (móvil) o tabla (escritorio). Dentro de
 * una tienda: pestañas por estado + buscador y la tabla del diseño. Paginación, borrar y
 * exportar son los mismos en los dos (`use-campaign-actions`).
 */
const Results: FC<ResultsProps> = ({
  campaigns,
  filters,
  setFilters,
  total,
  isLoading,
  storeId,
  forceCards = false,
  counts,
  duplicableId,
  onDuplicate,
}) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('lg'));
  const showCards = forceCards || isMobile;
  // Piloto mixed: resumen RCS de las campañas MIXED de esta página (1 sola llamada).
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

  const handleStats = useCallback((id: string) => window.open(statsHref(id), '_blank'), []);
  const handleEdit = useCallback((id: string) => window.open(editHref(id)), []);

  const toDeleteStart = nyStart(toDelete?.startDate);

  const pagination = (
    <Box
      p={storeId ? 1 : 2}
      display="flex"
      justifyContent="flex-end"
      sx={storeId ? { borderTop: '1px solid', borderColor: 'divider' } : undefined}
    >
      <TablePagination
        component="div"
        count={total}
        page={filters.page - 1}
        onPageChange={(_, newPage) => setFilters({ ...filters, page: newPage + 1 })}
        rowsPerPage={filters.limit}
        onRowsPerPageChange={(e) =>
          setFilters({ ...filters, limit: parseInt(e.target.value, 10), page: 1 })
        }
        rowsPerPageOptions={[5, 10, 15, 25, 50]}
        labelRowsPerPage="Filas por página:"
        labelDisplayedRows={({ from, to, count }) => `${from}–${to} de ${count}`}
        slotProps={{ select: { variant: 'outlined', size: 'small', sx: { p: 0 } } }}
      />
    </Box>
  );

  const confirmDelete = (
    <ConfirmDialog
      open={Boolean(toDelete)}
      severity="error"
      title="¿Eliminar esta campaña programada?"
      description="No se enviará a nadie. Esta acción no se puede deshacer."
      details={
        toDelete
          ? [
              ['Campaña', toDelete.title || 'Sin título'],
              ['Envío', toDeleteStart ? `${toDeleteStart.day} · ${toDeleteStart.time} NY` : '—'],
            ]
          : undefined
      }
      confirmLabel={deletion.isPending ? 'Eliminando…' : 'Eliminar'}
      loading={deletion.isPending}
      error={deletion.errorMessage}
      onConfirm={() => toDelete && deletion.mutate(toDelete._id)}
      onClose={() => setToDelete(null)}
    />
  );

  // Dentro de una tienda: el bloque del diseño (pestañas + buscador + tabla).
  if (storeId && !forceCards) {
    return (
      <PanelCard aria-label="Lista de campañas">
        <StoreCampaignsToolbar
          filters={filters}
          setFilters={setFilters}
          storeId={storeId}
          counts={counts}
        />
        <MixedSummaryBar
          summary={rcsSummary}
          mixedCount={mixedCount}
          campaigns={campaigns.filter(isMixed)}
          simple
        />
        {isLoading || campaigns.length > 0 ? (
          <StoreCampaignsTable
            campaigns={campaigns}
            isLoading={isLoading}
            rcsSummary={rcsSummary}
            duplicableId={duplicableId}
            onDuplicate={onDuplicate}
            onStats={handleStats}
            onEdit={handleEdit}
            onDelete={askDelete}
          />
        ) : (
          <EmptyBlock
            title="No hay campañas aquí"
            hint="Cambia el filtro o crea la primera con «Nueva campaña»."
          />
        )}
        {total > 0 && pagination}
        {confirmDelete}
      </PanelCard>
    );
  }

  return (
    <Card sx={{ overflow: 'hidden', border: `1px solid ${theme.palette.divider}` }}>
      <CampaignsFilters
        filters={filters}
        setFilters={setFilters}
        storeId={storeId}
        total={total}
      />

      {/* Totales RCS del piloto mixed (sólo si hay campañas MIXED en pantalla) */}
      <MixedSummaryBar
        summary={rcsSummary}
        mixedCount={mixedCount}
        campaigns={campaigns.filter(isMixed)}
      />

      {showCards ? (
        <Box sx={{ p: 2 }}>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' },
              gap: 2,
            }}
          >
            {isLoading
              ? Array.from({ length: 6 }).map((_, i) => <SkeletonCampaignCard key={i} />)
              : campaigns.map((campaign) => (
                  <CampaignCard
                    key={campaign._id}
                    campaign={campaign}
                    showStore={!storeId}
                    onStats={handleStats}
                    onEdit={handleEdit}
                    onDelete={askDelete}
                  />
                ))}
          </Box>
          {!isLoading && campaigns.length === 0 && (
            <Box
              textAlign="center"
              py={6}
            >
              <Typography
                color="text.secondary"
                fontWeight={600}
              >
                No hay campañas para los filtros seleccionados
              </Typography>
            </Box>
          )}
          {pagination}
        </Box>
      ) : (
        <>
          <CampaignsTable
            campaigns={campaigns}
            isLoading={isLoading}
            rcsSummary={rcsSummary}
            showStore={!storeId}
            onStats={handleStats}
            onEdit={handleEdit}
            onDelete={askDelete}
          />
          {pagination}
        </>
      )}

      {confirmDelete}
    </Card>
  );
};

export default Results;
