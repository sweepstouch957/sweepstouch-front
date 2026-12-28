'use client';

import { referralRewardClient } from '@/services/sweepstakes.service';
import { uploadCampaignImage } from '@/services/upload.service';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import type { ImageValue, ReferralRewardFormValues } from './constants';

/** Sube la imagen si se eligió una nueva; si no, deja la guardada (o vacío si se quitó). */
const resolveImage = async ({ file, url }: ImageValue) =>
  file ? (await uploadCampaignImage(file)).url : url;

/**
 * Premio por referidos de una tienda: lo guardado, el ranking de quién invitó,
 * los cupones emitidos, guardar y activar/pausar.
 */
export function useReferralReward(storeId: string) {
  const queryClient = useQueryClient();
  const configKey = ['referral-reward-config', storeId];

  const configQuery = useQuery({
    queryKey: configKey,
    queryFn: () => referralRewardClient.getConfig(storeId),
  });
  const statsQuery = useQuery({
    queryKey: ['referral-program-stats', storeId],
    queryFn: () => referralRewardClient.programStats(storeId),
  });
  const rewardsQuery = useQuery({
    queryKey: ['referral-reward-list', storeId],
    queryFn: () => referralRewardClient.listRewards(storeId),
  });

  const config = configQuery.data?.config;
  const active = config?.active ?? false;
  // Fallo de carga: guardar con los valores por defecto pisaría el premio que ya existe.
  const loadFailed = configQuery.isError && !configQuery.data;

  const save = useMutation({
    mutationFn: async (values: ReferralRewardFormValues) => {
      const imageUrl = await resolveImage(values.image);
      const bannerDesktopUrl = await resolveImage(values.bannerDesktop);
      const bannerMobileUrl = await resolveImage(values.bannerMobile);
      const res = await referralRewardClient.upsertConfig({
        storeId,
        active,
        title: values.title,
        amount: values.amount,
        minPurchase: values.minPurchase,
        imageUrl,
        bannerDesktopUrl,
        bannerMobileUrl,
        message: values.message,
        shareMessage: values.shareMessage,
        terms: values.terms,
        referredBonusCoupon: values.referredBonusCoupon,
        invitesRequired: values.invitesRequired,
        validDays: values.validDays,
        allowRepeatPhones: values.allowRepeatPhones,
      });
      return res.config;
    },
    onSuccess: () => {
      toast.success('Recompensa guardada.');
      return queryClient.invalidateQueries({ queryKey: configKey });
    },
    onError: (e: any) => toast.error(e?.response?.data?.error || 'No se pudo guardar.'),
  });

  const toggle = useMutation({
    mutationFn: () => referralRewardClient.toggleActive(storeId),
    onSuccess: (r) => {
      toast.success(r.active ? 'Recompensa activada' : 'Recompensa pausada');
      return queryClient.invalidateQueries({ queryKey: configKey });
    },
    onError: (e: any) => toast.error(e?.response?.data?.error || 'No se pudo cambiar el estado.'),
  });

  return {
    config,
    active,
    loading: configQuery.isLoading,
    loadFailed,
    retryLoad: () => configQuery.refetch(),
    /** Conteos de respaldo que vienen con la configuración. */
    fallback: configQuery.data?.metrics,
    stats: statsQuery.data,
    statsLoading: statsQuery.isLoading,
    statsFailed: statsQuery.isError,
    retryStats: () => statsQuery.refetch(),
    rewards: rewardsQuery.data?.data,
    rewardsLoading: rewardsQuery.isLoading,
    rewardsFailed: rewardsQuery.isError,
    retryRewards: () => rewardsQuery.refetch(),
    save,
    toggle,
  };
}
