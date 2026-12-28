'use client';

import { useQueries } from '@tanstack/react-query';
import { useConfirm } from '@/components/base/confirm';
import { formatDateTime } from '@/components/application-ui/tables/cashiers/cashier-helpers';
import { useMarkRewardPaid } from '@/hooks/fetching/cashiers/useCashierRewards';
import { rewardsService, type CashierProgress, type CashierReward } from '@/services/rewards.service';

export const isRewardPaid = (reward: CashierReward): boolean => reward.status === 'paid' || Boolean(reward.paidAt);

/** Lo que el ranking dice de una cajera en la columna «Premio». */
export interface Prize {
  state: 'loading' | 'error' | 'ready';
  /** Números nuevos que le faltan para el siguiente premio; null si no se sabe. */
  missing: number | null;
  /** Premios ganados que nadie le ha pagado, el más antiguo primero. */
  pending: CashierReward[];
}

export function summarizePrize(progress?: CashierProgress, rewards?: CashierReward[]): Pick<Prize, 'missing' | 'pending'> {
  return {
    missing: progress ? Math.max(0, progress.goal - progress.current) : null,
    pending: (rewards ?? [])
      .filter((reward) => !isRewardPaid(reward))
      .sort((a, b) => a.countAtAchievement - b.countAtAchievement),
  };
}

/**
 * Premio de cada cajera de la lista. Usa las mismas claves que el detalle
 * (`useCashierRewardProgress` / `useCashierRewards`), así comparten caché y
 * «marcar pagada» los refresca a todos. Acá no se refresca cada 30 s.
 */
export function usePrizes(storeId: string | undefined, cashierIds: string[]): Map<string, Prize> {
  const enabled = Boolean(storeId);
  const progress = useQueries({
    queries: cashierIds.map((cashierId) => ({
      queryKey: ['rewards', 'progress', cashierId, storeId],
      queryFn: () => rewardsService.getProgress(cashierId, storeId as string),
      enabled,
      staleTime: 60_000,
    })),
  });
  // El progreso es el que registra los premios recién ganados: la lista se pide después.
  const rewards = useQueries({
    queries: cashierIds.map((cashierId, index) => ({
      queryKey: ['rewards', 'list', cashierId, storeId],
      queryFn: () => rewardsService.listRewards(cashierId, storeId as string),
      enabled: enabled && !progress[index]?.isPending,
      staleTime: 15_000,
    })),
  });

  return new Map(
    cashierIds.map((cashierId, index) => {
      const p = progress[index];
      const r = rewards[index];
      const state: Prize['state'] =
        p?.isPending || r?.isPending ? 'loading' : p?.isError && r?.isError ? 'error' : 'ready';
      return [cashierId, { state, ...summarizePrize(p?.data, r?.data) }];
    })
  );
}

/** Los premios por pagar de un grupo de cajeras: cuántos son y de quién. */
export function pendingPrizes(
  members: ReadonlyArray<{ cashierId: string; name: string | null }>,
  prizes: Map<string, Prize>
): { count: number; names: string[]; loading: boolean } {
  const owed = members.filter((member) => (prizes.get(member.cashierId)?.pending.length ?? 0) > 0);
  return {
    count: owed.reduce((sum, member) => sum + (prizes.get(member.cashierId)?.pending.length ?? 0), 0),
    names: owed.map((member) => member.name?.trim() || 'Sin nombre'),
    loading: members.some((member) => prizes.get(member.cashierId)?.state === 'loading'),
  };
}

/**
 * Marcar un premio como pagado. Es dinero y no se deshace desde el panel: siempre
 * pasa por la confirmación, que queda abierta si falla para reintentar.
 */
export function usePayReward() {
  const confirm = useConfirm();
  const markPaid = useMarkRewardPaid();

  const askPay = (cashierName: string, reward: CashierReward) =>
    confirm({
      title: '¿Marcar recompensa como pagada?',
      description: 'Queda registrada como pagada hoy y no se puede deshacer desde el panel.',
      details: [
        ['Cajera', cashierName],
        ['Recompensa por', `${reward.countAtAchievement.toLocaleString('es')} números nuevos`],
        ['Lograda el', formatDateTime(reward.achievedAt)],
      ],
      severity: 'primary',
      confirmLabel: 'Sí, ya se pagó',
      action: () => markPaid.mutateAsync(reward._id),
    });

  return { askPay, isPaying: markPaid.isPending };
}
