'use client';

import ConfirmDialog from '@/components/base/confirm-dialog';
import DataState from '@/components/base/data-state';
import PageHeading from '@/components/base/page-heading';
import { useSweepstakes } from '@/hooks/fetching/sweepstakes/useSweepstakes';
import { useCustomization } from '@/hooks/use-customization';
import type { Promo } from '@/services/promo.service';
import {
  AutoAwesome,
  Campaign,
  CheckCircleOutline,
  HourglassEmpty,
  PlayCircleOutline,
} from '@mui/icons-material';
import {
  Box,
  Button,
  Card,
  Container,
  Grid,
  Skeleton,
  Typography,
  alpha,
  useTheme,
} from '@mui/material';
import { useState, type ReactNode } from 'react';
import { BulkByImageDialog } from '../../dialogs/promo/bulk-by-image-dialog';
import { CreateOrEditPromoModal } from '../../dialogs/promo/promoDialog';
import { PromoFiltersBar } from './promo-filters';
import { PromoResults } from './results';
import { useAdsT } from './use-ads-t';
import { usePromosDashboard } from './use-promos-dashboard';

interface PromoDashboardProps {
  storeId?: string;
}

interface StatCardProps {
  label: string;
  value: number;
  icon: ReactNode;
  color: string;
  loading?: boolean;
}

const StatCard = ({ label, value, icon, color, loading }: StatCardProps) => (
  <Card
    elevation={0}
    sx={{
      p: { xs: 1.75, sm: 2.5 },
      border: '1px solid',
      borderColor: 'divider',
      display: 'flex',
      alignItems: 'center',
      gap: 2,
      transition: 'border-color 0.2s ease, background-color 0.2s ease',
      '&:hover': {
        borderColor: color,
        bgcolor: alpha(color, 0.06),
      },
      '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
    }}
  >
    <Box
      sx={{
        width: { xs: 40, sm: 48 },
        height: { xs: 40, sm: 48 },
        borderRadius: 2,
        bgcolor: alpha(color, 0.1),
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color,
        flexShrink: 0,
      }}
    >
      {icon}
    </Box>
    <Box>
      {loading ? (
        <>
          <Skeleton
            width={36}
            height={28}
            sx={{ mb: 0.25 }}
          />
          <Skeleton
            width={72}
            height={14}
          />
        </>
      ) : (
        <>
          <Typography
            variant="h5"
            fontWeight={700}
            lineHeight={1.1}
            sx={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {value}
          </Typography>
          <Typography
            variant="body2"
            color="text.secondary"
            mt={0.25}
            sx={{ fontSize: { xs: '0.78rem', sm: '0.875rem' } }}
          >
            {label}
          </Typography>
        </>
      )}
    </Box>
  </Card>
);

/** Esqueleto de la lista mientras llega la primera página. */
const ListSkeleton = () => (
  <Card
    elevation={0}
    sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}
  >
    {[...Array(6)].map((_, i) => (
      <Box
        key={i}
        sx={{
          px: 3,
          py: 2,
          borderBottom: '1px solid',
          borderColor: 'divider',
          display: 'flex',
          alignItems: 'center',
          gap: 2,
        }}
      >
        <Skeleton
          variant="rounded"
          width={48}
          height={48}
          sx={{ borderRadius: 2, flexShrink: 0 }}
        />
        <Box flex={1}>
          <Skeleton
            width="40%"
            height={16}
            sx={{ mb: 0.75 }}
          />
          <Skeleton
            width="25%"
            height={12}
          />
        </Box>
        <Skeleton
          width={64}
          height={24}
          sx={{ borderRadius: 10 }}
        />
        <Skeleton
          width={72}
          height={24}
          sx={{ borderRadius: 10 }}
        />
      </Box>
    ))}
  </Card>
);

/** Anuncios de una tienda (`storeId`) o de todas: sólo arma la pantalla; los datos viven en el hook. */
export const PromoDashboard = ({ storeId }: PromoDashboardProps) => {
  const customization = useCustomization();
  const t = useAdsT();
  const theme = useTheme();
  const ads = usePromosDashboard(storeId);
  const { data: sweepstakes, isLoading: loadingSweepstakes } = useSweepstakes();

  // Diálogo de crear/editar: cerrado, o abierto con el anuncio a editar (sin él, uno nuevo).
  const [editor, setEditor] = useState<{ promo?: Promo } | null>(null);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  // URL de la pieza que se va a arreglar en masa; vacío = diálogo cerrado
  const [bulkImage, setBulkImage] = useState('');

  const statCards = [
    {
      label: t('Total Ads'),
      value: ads.stats.total,
      icon: <Campaign />,
      color: theme.palette.primary.main,
    },
    {
      label: t('Active ads'),
      value: ads.stats.active,
      icon: <PlayCircleOutline />,
      color: theme.palette.info.main,
    },
    {
      label: t('Pending ads'),
      value: ads.stats.pending,
      icon: <HourglassEmpty />,
      color: theme.palette.warning.main,
    },
    {
      label: t('Completed ads'),
      value: ads.stats.completed,
      icon: <CheckCircleOutline />,
      color: theme.palette.success.main,
    },
  ];

  const confirmDelete = () => {
    if (!pendingDelete) return;
    ads.remove.mutate(pendingDelete, { onSettled: () => setPendingDelete(null) });
  };

  return (
    <>
      <Container
        sx={{ py: { xs: 2, sm: 3 } }}
        maxWidth={customization.stretch ? false : 'xl'}
      >
        <PageHeading
          sx={{ px: 0 }}
          title={t(storeId ? 'Store Ads' : 'Ads Management')}
          description={t(
            storeId
              ? 'Active promotions for this store'
              : 'Manage and monitor all your ads and promotions'
          )}
          actions={
            <Button
              variant="contained"
              startIcon={<AutoAwesome fontSize="small" />}
              onClick={() => setEditor({})}
              sx={{
                mt: { xs: 2, md: 0 },
                borderRadius: 2,
                px: 3,
                fontWeight: 600,
                textTransform: 'none',
                minHeight: 44,
                width: { xs: '100%', md: 'auto' },
              }}
            >
              {t('New Ad')}
            </Button>
          }
        />

        <Grid
          container
          spacing={2}
          sx={{ mt: 0.5, mb: 3 }}
        >
          {statCards.map((card) => (
            <Grid
              item
              xs={6}
              sm={3}
              key={card.label}
            >
              <StatCard
                {...card}
                loading={ads.stats.loading}
              />
            </Grid>
          ))}
        </Grid>

        <PromoFiltersBar
          value={ads.filters}
          onChange={ads.setFilters}
          // La acción masiva toca todas las tiendas: dentro de una tienda no se ofrece.
          onBulkByImage={storeId ? undefined : setBulkImage}
          resultCount={ads.isPending || ads.isError ? undefined : ads.total}
        />

        {ads.isPending ? (
          <ListSkeleton />
        ) : ads.isError ? (
          <DataState
            error
            onRetry={() => ads.retry()}
          >
            {null}
          </DataState>
        ) : (
          <PromoResults
            promos={ads.promos}
            total={ads.total}
            page={ads.page}
            limit={ads.limit}
            hasFilters={ads.hasFilters}
            onChangePage={ads.setPage}
            onChangeLimit={ads.setLimit}
            onEdit={(promo) => setEditor({ promo })}
            onDelete={setPendingDelete}
            idStore={storeId}
          />
        )}
      </Container>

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
      <BulkByImageDialog
        open={Boolean(bulkImage)}
        imageUrl={bulkImage}
        onClose={() => setBulkImage('')}
        onDone={ads.invalidate}
      />
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
        severity="error"
        title={t('Are you sure you want to delete this promotion?')}
        description={t('The ad stops showing right away.')}
        confirmLabel={t('Delete')}
        loading={ads.remove.isPending}
      />
    </>
  );
};
