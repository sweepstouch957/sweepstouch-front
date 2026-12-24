'use client';

import { welcomeCouponClient } from '@/services/sweepstakes.service';
import { uploadCampaignImage } from '@/services/upload.service';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { endOfDay, startOfDay, subDays } from 'date-fns';
import { useMemo } from 'react';
import toast from 'react-hot-toast';
import { toDollars, toPercent, type WelcomeCouponFormValues } from './constants';

export const TREND_DAYS = 30;

const isNotFound = (e: unknown) => (e as any)?.response?.status === 404;

/** El cupón de bienvenida de una tienda: lo guardado, sus números, guardar y activar/pausar. */
export function useWelcomeCoupon(storeId: string) {
  const queryClient = useQueryClient();
  const configKey = ['welcome-coupon-config', storeId];

  const configQuery = useQuery({
    queryKey: configKey,
    queryFn: () => welcomeCouponClient.getConfig(storeId),
    // 404 = la tienda aún no tiene cupón: no es un fallo, no se reintenta.
    retry: (n, e) => !isNotFound(e) && n < 2,
  });
  // Tras un 404 no hay cupón aunque quede uno viejo en la cache de la query.
  const config = configQuery.isError ? undefined : configQuery.data?.config;
  // Fallo real de carga: guardar con el formulario vacío pisaría el cupón que ya existe.
  const loadFailed = configQuery.isError && !isNotFound(configQuery.error);
  const active = config?.active ?? false;

  // La tendencia se pide acotada: sin rango el backend devolvía todo el historial y el
  // eje (día del mes) repetía etiquetas en cuanto había más de un mes de datos.
  const trendRange = useMemo(() => {
    const now = new Date();
    return {
      startDate: startOfDay(subDays(now, TREND_DAYS - 1)).toISOString(),
      endDate: endOfDay(now).toISOString(),
    };
  }, []);

  const metricsQuery = useQuery({
    queryKey: ['welcome-coupon-metrics', storeId, trendRange.startDate],
    queryFn: () => welcomeCouponClient.getMetrics(storeId, trendRange),
    // Sin cupón guardado el backend contesta 404: no hay nada que medir todavía.
    enabled: !!config,
    retry: 2,
  });

  const save = useMutation({
    mutationFn: async (values: WelcomeCouponFormValues) => {
      const welcomeImageUrl = values.image.file
        ? (await uploadCampaignImage(values.image.file)).url
        : values.image.url;
      const res = await welcomeCouponClient.upsertConfig({
        storeId,
        active,
        welcomeMessage: values.welcomeMessage,
        welcomeImageUrl,
        title: values.title,
        discountPercentage: toPercent(values.discountPercentage),
        validFrom: values.validFrom,
        validUntil: values.validUntil,
        minPurchaseAmount: toDollars(values.minPurchaseAmount),
        terms: values.terms,
      });
      return res.config;
    },
    onSuccess: () => {
      toast.success('Cupón guardado.');
      return queryClient.invalidateQueries({ queryKey: configKey });
    },
    onError: (e: any) => toast.error(e?.response?.data?.error || 'No se pudo guardar el cupón.'),
  });

  const toggle = useMutation({
    mutationFn: () => welcomeCouponClient.toggleActive(storeId),
    onSuccess: (data) => {
      toast.success(data.active ? 'Cupón activado' : 'Cupón pausado');
      return queryClient.invalidateQueries({ queryKey: configKey });
    },
    // Sin cupón guardado el interruptor fallaba en silencio.
    onError: (e: any) =>
      toast.error(
        isNotFound(e)
          ? 'Primero guarda el cupón; después lo puedes activar.'
          : 'No se pudo cambiar el estado.'
      ),
  });

  return {
    config,
    active,
    loading: configQuery.isLoading,
    loadFailed,
    retryLoad: () => configQuery.refetch(),
    metrics: metricsQuery.data?.metrics,
    metricsLoading: metricsQuery.isLoading,
    metricsFailed: metricsQuery.isError,
    retryMetrics: () => metricsQuery.refetch(),
    save,
    toggle,
  };
}
