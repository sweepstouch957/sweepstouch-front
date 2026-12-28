'use client';

import type { ReferralRewardConfig } from '@/services/sweepstakes.service';
import { Skeleton, Stack } from '@mui/material';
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
import {
  REFERRAL_DEFAULTS,
  referralRewardSchema,
  toFormValues,
  type ReferralRewardFormValues,
} from './constants';
import IssuedCoupons from './IssuedCoupons';
import ReferralRewardForm from './ReferralRewardForm';
import ReferrersTable from './ReferrersTable';
import { useReferralReward } from './use-referral-reward';

interface Props {
  storeId: string;
  /** Lo usan las pestañas de "Cupones y referidos" para no perder cambios al cambiar de pestaña. */
  onDirtyChange?: (dirty: boolean) => void;
}

/**
 * Premio por referidos, por tienda: desde su cuenta el cliente invita a sus
 * amigos y gana un cupón con código para la caja.
 */
const ReferralRewardsPanel = ({ storeId, onDirtyChange }: Props) => {
  const reward = useReferralReward(storeId);
  const { form, formId, isDirty, submit } = useRewardForm<
    ReferralRewardFormValues,
    ReferralRewardConfig
  >({
    schema: referralRewardSchema,
    config: reward.config,
    toValues: toFormValues,
    onSubmit: reward.save.mutateAsync,
    onDirtyChange,
  });

  const handleToggle = () => {
    if (!reward.active) {
      // Sin configuración guardada el backend crea una con valores por defecto y la
      // deja en vivo: se exige guardar primero lo que se ve en pantalla.
      if (!reward.config) {
        toast.error('Primero guarda la recompensa; después la puedes activar.');
        return;
      }
      if (isDirty) {
        toast.error('Guarda los cambios antes de activar la recompensa.');
        return;
      }
    }
    reward.toggle.mutate();
  };

  if (reward.loading) return <RewardsSkeleton />;

  const friends = reward.config?.invitesRequired ?? REFERRAL_DEFAULTS.invitesRequired;
  const totals = reward.stats?.totals;
  const kpis = [
    { label: 'Invitados', value: totals?.invites },
    { label: 'Nuevos en la base', value: totals?.newCustomers },
    { label: 'Cupones ganados', value: totals?.coupons ?? reward.fallback?.awarded },
    { label: 'Canjeados en caja', value: totals?.redeemed ?? reward.fallback?.redeemed },
  ];
  // Sin dato (falló la carga) no se pinta un 0 que parezca real.
  const total = (value?: number) => {
    if (reward.statsLoading) return <Skeleton width={44} />;
    if (value === undefined) return reward.statsFailed ? '—' : '0';
    return value.toLocaleString('es');
  };

  return (
    <Stack gap={2}>
      <ProgramSummary>
        <ProgramStatusCard
          title="Premio por referidos"
          hint={`El cliente invita a ${friends} ${friends === 1 ? 'amigo' : 'amigos'} desde su cuenta y gana un cupón con código para la caja.`}
          active={reward.active}
          onToggle={handleToggle}
          disabled={reward.toggle.isPending || reward.loadFailed}
        />
        <ProgramStats>
          <StatRow min={130}>
            {kpis.map((kpi) => (
              <StatTile
                key={kpi.label}
                label={kpi.label}
                value={total(kpi.value)}
                hint="En total"
              />
            ))}
          </StatRow>
        </ProgramStats>
      </ProgramSummary>

      {reward.loadFailed && (
        <RetryAlert onRetry={reward.retryLoad}>
          No se pudo cargar la recompensa de esta tienda. No se puede guardar hasta que cargue.
        </RetryAlert>
      )}

      <ReferralRewardForm
        formId={formId}
        control={form.control}
        onSubmit={submit}
      />

      <ReferrersTable
        stats={reward.stats}
        loading={reward.statsLoading}
        failed={reward.statsFailed}
        onRetry={reward.retryStats}
        rewards={reward.rewards}
      />

      <IssuedCoupons
        rewards={reward.rewards}
        loading={reward.rewardsLoading}
        failed={reward.rewardsFailed}
        onRetry={reward.retryRewards}
      />

      <SaveBar
        formId={formId}
        isDirty={isDirty}
        saving={reward.save.isPending}
        disabled={reward.loadFailed}
      />
    </Stack>
  );
};

export default ReferralRewardsPanel;
