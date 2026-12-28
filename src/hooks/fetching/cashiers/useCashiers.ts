'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { formatISO } from 'date-fns';
import toast from 'react-hot-toast';
import {
  createCashier,
  getCashierRanking,
  getCashierStats,
  getSmsAudit,
  type CashierCreatePayload,
} from '@/services/cashier.service';
import { sweepstakesClient } from '@/services/sweepstakes.service';
import { apiErrorMessage } from '@/utils/api-error';
import { fromYMD } from '@/utils/ymd-range';

type RankingParams = Parameters<typeof getCashierRanking>[0];
type StatsParams = { startDate: string; endDate: string; storeId?: string };
type SmsAuditParams = { storeId: string; startDate: string; endDate: string };

export const cashierKeys = {
  all: ['cashiers'] as const,
  ranking: (params: RankingParams) => ['cashiers', 'ranking', params] as const,
  stats: (cashierId: string | undefined, params: StatsParams) =>
    ['cashiers', 'stats', cashierId, params] as const,
  smsAudit: (params: SmsAuditParams) => ['sms-audit', params] as const,
  audience: (storeId: string, startISO: string, endISO: string) =>
    ['audience-windows', storeId, startISO, endISO] as const,
};

/** Ranking de cajeras del rango. El orden y la posición los pone el backend. */
export function useCashierRanking(params: RankingParams) {
  return useQuery({
    queryKey: cashierKeys.ranking(params),
    queryFn: () => getCashierRanking(params),
    enabled: Boolean(params.startDate && params.endDate),
    // Al paginar o buscar se conserva la página anterior hasta que llega la nueva.
    placeholderData: keepPreviousData,
  });
}

/** Participaciones de una cajera en el rango. */
export function useCashierStats(cashierId: string | undefined, params: StatsParams) {
  return useQuery({
    queryKey: cashierKeys.stats(cashierId, params),
    queryFn: () => getCashierStats({ cashierId: cashierId as string, ...params }),
    enabled: Boolean(cashierId && params.startDate && params.endDate),
    staleTime: 60_000,
  });
}

export function useCreateCashier() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CashierCreatePayload) => createCashier(payload),
    onSuccess: () => {
      toast.success('Cajera creada');
      // Todo 'cashiers': la tabla lee del ranking, no de la lista.
      return qc.invalidateQueries({ queryKey: cashierKeys.all });
    },
    onError: (err) => toast.error(apiErrorMessage(err, 'No se pudo crear la cajera')),
  });
}

/** Números registrados por las cajeras de la tienda y qué pasó con su SMS. */
export function useSmsAudit(params: SmsAuditParams) {
  return useQuery({
    queryKey: cashierKeys.smsAudit(params),
    queryFn: () => getSmsAudit(params),
    enabled: Boolean(params.storeId && params.startDate && params.endDate),
    staleTime: 30_000,
  });
}

/** Crecimiento de audiencia de la tienda por día. Recibe días locales 'YYYY-MM-DD'. */
export function useAudienceWindows(storeId: string, startDate: string, endDate: string) {
  // El endpoint espera fecha con hora y zona: se manda la medianoche local de cada día.
  const startISO = startDate ? formatISO(fromYMD(startDate)) : '';
  const endISO = endDate ? formatISO(fromYMD(endDate)) : '';
  return useQuery({
    queryKey: cashierKeys.audience(storeId, startISO, endISO),
    queryFn: () => sweepstakesClient.getAudienceWindows(storeId, startISO, endISO),
    enabled: Boolean(storeId && startISO && endISO),
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });
}
