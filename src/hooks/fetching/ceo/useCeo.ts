import { ceoService, type InfobipInvoiceInput } from '@/services/ceo.service';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

// El backend recalcula cada 10 minutos: no hace falta volver a pedir antes.
const STALE_TIME = 1000 * 60 * 10;
const base = { staleTime: STALE_TIME, placeholderData: keepPreviousData } as const;

/** Qué pantallas ve el rol y cuál es el último mes cerrado. */
export const useCeoAccess = () =>
  useQuery({
    queryKey: ['ceo', 'access'],
    queryFn: ceoService.access,
    staleTime: STALE_TIME,
    retry: false,
  });

export const useCeoSummary = (month: string, enabled = true) =>
  useQuery({
    queryKey: ['ceo', 'summary', month],
    queryFn: () => ceoService.summary(month),
    enabled: enabled && !!month,
    ...base,
  });

export const useCeoDecisions = (month: string, enabled = true) =>
  useQuery({
    queryKey: ['ceo', 'decisions', month],
    queryFn: () => ceoService.decisions(month),
    enabled: enabled && !!month,
    ...base,
  });

export const useCeoStores = (month: string, enabled = true) =>
  useQuery({
    queryKey: ['ceo', 'stores', month],
    queryFn: () => ceoService.stores(month),
    enabled: enabled && !!month,
    ...base,
  });

export const useCeoCosts = (year: number, enabled = true) =>
  useQuery({
    queryKey: ['ceo', 'costs', year],
    queryFn: () => ceoService.costs(year),
    enabled: enabled && !!year,
    ...base,
  });

export const useCeoAudience = (year: number, enabled = true) =>
  useQuery({
    queryKey: ['ceo', 'audience', year],
    queryFn: () => ceoService.audience(year),
    enabled: enabled && !!year,
    ...base,
  });

export const useCeoRcs = (month: string, enabled = true) =>
  useQuery({
    queryKey: ['ceo', 'rcs', month],
    queryFn: () => ceoService.rcs(month),
    enabled: enabled && !!month,
    ...base,
  });

export const useCeoAlerts = (month: string, enabled = true) =>
  useQuery({
    queryKey: ['ceo', 'alerts', month],
    queryFn: () => ceoService.alerts(month),
    enabled: enabled && !!month,
    ...base,
  });

/** Cargar la factura mensual de Infobip: al guardar, todo el tablero se vuelve a pedir. */
export function useSaveInfobipInvoice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (invoice: InfobipInvoiceInput) => ceoService.saveInfobipInvoice(invoice),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['ceo'] }),
  });
}
