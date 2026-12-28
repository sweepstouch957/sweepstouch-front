import { useAuth } from '@/hooks/use-auth';
import schedulingService, {
  type RescheduleAppointmentPayload,
} from '@/services/scheduling.service';
import storesService from '@/services/store.service';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import toast from 'react-hot-toast';
import { buildAgendaItems, type AgendaItem } from './agenda-model';

const KEYS = {
  slots: ['slots'],
  appointments: ['appointments'],
  storeRequests: ['storeRequests'],
} as const;

const serverMessage = (error: any, fallback: string): string =>
  error?.response?.data?.error || error?.response?.data?.message || fallback;

/** Lo que muestra la pantalla: mis horarios y la lista de citas y solicitudes. */
export function useAgenda() {
  const { user } = useAuth();
  const userId: string | undefined = user?._id;

  const slots = useQuery({
    queryKey: [...KEYS.slots, userId],
    queryFn: () => schedulingService.getSlots({ agentId: userId }),
    enabled: !!userId,
  });
  const appointments = useQuery({
    queryKey: [...KEYS.appointments, userId],
    queryFn: () => schedulingService.getAppointments({ promoterId: userId }),
    enabled: !!userId,
  });
  const storeRequests = useQuery({
    queryKey: KEYS.storeRequests,
    queryFn: () => storesService.getStoreRequests(),
  });

  const items = useMemo(
    () => buildAgendaItems(appointments.data ?? [], storeRequests.data ?? []),
    [appointments.data, storeRequests.data]
  );
  const mySlots = useMemo(() => (Array.isArray(slots.data) ? slots.data : []), [slots.data]);
  const queries = [slots, appointments, storeRequests];

  return {
    items,
    slots: mySlots,
    isLoading: queries.some((query) => query.isLoading),
    isError: queries.some((query) => query.isError),
    retry: () => queries.forEach((query) => void query.refetch()),
  };
}

/** Marca una hora como disponible a nombre de quien tiene la sesión abierta. */
export function useCreateSlot() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ date, time }: { date: string; time: string }) =>
      schedulingService.createSlot({
        date,
        time,
        agentId: user?._id || '',
        agentEmail: user?.email || '',
        agentName: `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || user?.name || '',
      }),
    onSuccess: () => {
      toast.success('Horario agregado');
      queryClient.invalidateQueries({ queryKey: KEYS.slots });
    },
    onError: (error) => toast.error(serverMessage(error, 'No se pudo agregar el horario')),
  });
}

export function useDeleteSlot() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (slotId: string) => schedulingService.deleteSlot(slotId),
    onSuccess: () => {
      toast.success('Horario quitado');
      queryClient.invalidateQueries({ queryKey: KEYS.slots });
    },
    onError: (error) => toast.error(serverMessage(error, 'No se pudo quitar el horario')),
  });
}

/** Una solicitud guarda su fecha en la tienda; una cita, en el servicio de agenda. */
export function useReschedule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ item, data }: { item: AgendaItem; data: RescheduleAppointmentPayload }) =>
      item.source === 'store-request'
        ? storesService.updateStoreRequest(item.id, {
            demoDate: data.date,
            demoTimeSlot: data.time,
          })
        : schedulingService.rescheduleAppointment(item.id, data),
    onSuccess: () => {
      toast.success('La cita quedó con la nueva fecha');
      Object.values(KEYS).forEach((queryKey) => queryClient.invalidateQueries({ queryKey }));
    },
    onError: (error) => toast.error(serverMessage(error, 'No se pudo cambiar la fecha de la cita')),
  });
}

/**
 * Tipo de negocio de una solicitud. Es el único dato de la solicitud que se edita desde
 * acá y se guarda al elegirlo: un formulario entero para una lista de once opciones sobra.
 */
export function useUpdateBusinessType() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, businessType }: { id: string; businessType: string }) =>
      storesService.updateStoreRequest(id, { businessType }),
    onSuccess: () => {
      toast.success('Tipo de negocio guardado');
      queryClient.invalidateQueries({ queryKey: KEYS.storeRequests });
    },
    onError: () => toast.error('No se pudo guardar el tipo de negocio'),
  });
}
