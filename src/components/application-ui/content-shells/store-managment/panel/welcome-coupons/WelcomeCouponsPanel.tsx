'use client';

import type { WelcomeCouponConfig } from '@/services/sweepstakes.service';
import { Box, Skeleton, Stack } from '@mui/material';
import toast from 'react-hot-toast';
import { StatRow, StatTile } from '../../panel-kit';
import {
  ProgramStats,
  ProgramSummary,
  RetryAlert,
  RewardsSkeleton,
  SaveBar,
} from '../rewards/form-kit';
import ProgramStatusCard from '../rewards/ProgramStatusCard';
import { useRewardForm } from '../rewards/use-reward-form';
import { toFormValues, welcomeCouponSchema, type WelcomeCouponFormValues } from './constants';
import CouponPreview from './CouponPreview';
import CouponTrend from './CouponTrend';
import { useWelcomeCoupon } from './use-welcome-coupon';
import WelcomeCouponForm from './WelcomeCouponForm';

interface Props {
  storeId: string;
  /** Lo usan las pestañas de "Cupones y referidos" para no perder cambios al cambiar de pestaña. */
  onDirtyChange?: (dirty: boolean) => void;
}

const TOTALS = [
  { key: 'totalWelcomeSent', label: 'Cupones enviados' },
  { key: 'totalNewCustomers', label: 'Clientes nuevos' },
  { key: 'totalExisting', label: 'Ya eran clientes' },
] as const;

/** Cupón de bienvenida: el cupón que recibe por mensaje quien se suscribe a la tienda. */
const WelcomeCouponsPanel = ({ storeId, onDirtyChange }: Props) => {
  const coupon = useWelcomeCoupon(storeId);
  const { form, formId, isDirty, submit } = useRewardForm<
    WelcomeCouponFormValues,
    WelcomeCouponConfig
  >({
    schema: welcomeCouponSchema,
    config: coupon.config,
    toValues: toFormValues,
    onSubmit: coupon.save.mutateAsync,
    onDirtyChange,
  });

  const handleToggle = () => {
    // Se activaría lo último guardado, no lo que hay en pantalla.
    if (!coupon.active && isDirty) {
      toast.error('Guarda los cambios antes de activar el cupón.');
      return;
    }
    coupon.toggle.mutate();
  };

  if (coupon.loading) return <RewardsSkeleton />;

  const { metrics } = coupon;
  // Sin dato (falló la carga) no se pinta un 0 que parezca real.
  const total = (value?: number) => {
    if (coupon.metricsLoading) return <Skeleton width={44} />;
    if (coupon.metricsFailed) return '—';
    return (value ?? 0).toLocaleString('es');
  };

  return (
    <Stack gap={2}>
      <ProgramSummary>
        <ProgramStatusCard
          title="Cupón de bienvenida"
          hint="Quien se suscribe recibe este cupón en un mensaje, sin que nadie haga nada."
          active={coupon.active}
          onToggle={handleToggle}
          disabled={coupon.toggle.isPending || coupon.loadFailed}
        />
        <ProgramStats>
          <StatRow min={130}>
            {TOTALS.map(({ key, label }) => (
              <StatTile
                key={key}
                label={label}
                value={total(metrics?.[key])}
                hint="En total"
              />
            ))}
          </StatRow>
        </ProgramStats>
      </ProgramSummary>

      {coupon.loadFailed && (
        <RetryAlert onRetry={coupon.retryLoad}>
          No se pudo cargar el cupón de esta tienda. No se puede guardar hasta que cargue.
        </RetryAlert>
      )}
      {coupon.metricsFailed && (
        <RetryAlert
          severity="warning"
          onRetry={coupon.retryMetrics}
        >
          No se pudieron cargar los números del cupón.
        </RetryAlert>
      )}

      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: 2 }}>
        <WelcomeCouponForm
          formId={formId}
          control={form.control}
          onSubmit={submit}
        />
        <CouponPreview control={form.control} />
      </Box>

      <CouponTrend
        trend={metrics?.dailyTrend ?? []}
        loading={coupon.metricsLoading}
        failed={coupon.metricsFailed}
        hasCoupon={!!coupon.config}
      />

      <SaveBar
        formId={formId}
        isDirty={isDirty}
        saving={coupon.save.isPending}
        disabled={coupon.loadFailed}
      />
    </Stack>
  );
};

export default WelcomeCouponsPanel;
