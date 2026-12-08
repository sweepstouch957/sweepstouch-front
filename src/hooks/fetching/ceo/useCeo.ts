import {
  ceoService,
  type CeoPacePeriod,
  type CeoSettings,
  type InfobipInvoiceInput,
} from '@/services/ceo.service';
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

/** Lo que va de la semana/mes contra el mismo tramo de los 3 anteriores (siempre "hoy"). */
export const useCeoPace = (period: CeoPacePeriod, enabled = true) =>
  useQuery({
    queryKey: ['ceo', 'pace', period],
    queryFn: () => ceoService.pace(period),
    enabled,
    ...base,
  });

/** Morosidad de hoy: % vencido, rankings y conciliación. */
export const useCeoCollections = (enabled = true) =>
  useQuery({
    queryKey: ['ceo', 'collections'],
    queryFn: ceoService.collections,
    enabled,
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

/** Metas del CEO y destinatarios del resumen semanal. */
export const useCeoSettings = (enabled = true) =>
  useQuery({
    queryKey: ['ceo', 'settings'],
    queryFn: ceoService.settings,
    enabled,
    staleTime: STALE_TIME,
  });

/** Al guardar los ajustes, el resumen y las alertas se vuelven a pedir (dependen de las metas). */
export function useSaveCeoSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (patch: Partial<Pick<CeoSettings, 'goals' | 'weeklyRecipients'>>) =>
      ceoService.saveSettings(patch),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['ceo'] }),
  });
}

/** El correo semanal tal como saldría hoy: se pide sólo al abrir la vista previa. */
export const useCeoWeeklyPreview = (enabled: boolean) =>
  useQuery({
    queryKey: ['ceo', 'weekly-preview'],
    queryFn: ceoService.weeklyPreview,
    enabled,
    staleTime: STALE_TIME,
  });

/** Teléfonos vinculados a la app del CEO. */
export const useCeoAppDevices = () =>
  useQuery({ queryKey: ['ceo', 'app-devices'], queryFn: ceoService.appDevices });

export function usePairCeoAppDevice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => ceoService.pairAppDevice(name),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['ceo', 'app-devices'] }),
  });
}

export function useRevokeCeoAppDevice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => ceoService.revokeAppDevice(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['ceo', 'app-devices'] }),
  });
}

/** Mandar ya el resumen semanal a la lista guardada. */
export const useSendCeoWeeklySummary = () =>
  useMutation({ mutationFn: ceoService.sendWeeklySummary });
