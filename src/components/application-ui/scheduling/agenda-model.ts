/**
 * La agenda junta dos cosas del backend en una sola lista: las citas ya agendadas
 * (scheduling-service) y las solicitudes de tienda que todavía no tienen cita.
 */
import type { Appointment, Slot } from '@/services/scheduling.service';
import { format } from 'date-fns';
import { isOnToday, toTimestamp } from './agenda-dates';

type AgendaSource = 'appointment' | 'store-request';
export type AgendaTab = 'list' | 'calendar' | 'slots';
export type StatusFilter = 'all' | 'confirmed' | 'pending';

export interface AgendaItem {
  id: string;
  source: AgendaSource;
  name: string;
  contact: string;
  date?: string;
  /** "HH:mm", o vacío si todavía no tiene hora. */
  time: string;
  status: string;
  link?: string;
  scheduledAt?: string;
  phone?: string;
  email?: string;
  city?: string;
  zipCode?: string;
  businessType?: string;
  estimatedVolume?: string | number;
}

/** Datos del lead que el backend copia a la cita y que el tipo del service no declara. */
type AppointmentRecord = Appointment & {
  city?: string;
  zipCode?: string;
  businessType?: string;
  estimatedMonthlyMessages?: string | number;
};

type Tone = 'neutral' | 'success' | 'warning' | 'error';

export const KIND_LABEL: Record<AgendaSource, string> = {
  appointment: 'Cita agendada',
  'store-request': 'Solicitud de tienda',
};

const STATUS_META: Record<string, { label: string; tone: Tone }> = {
  scheduled: { label: 'Agendada', tone: 'success' },
  confirmed: { label: 'Confirmada', tone: 'success' },
  converted: { label: 'Ya es cliente', tone: 'success' },
  pending: { label: 'Por confirmar', tone: 'warning' },
  contacted: { label: 'Ya se le contactó', tone: 'warning' },
  completed: { label: 'Realizada', tone: 'neutral' },
  cancelled: { label: 'Cancelada', tone: 'error' },
  rejected: { label: 'Rechazada', tone: 'error' },
};

/** Un estado que el backend agregue antes que el front se muestra tal cual, sin color. */
export const statusMeta = (status?: string) =>
  STATUS_META[status ?? ''] ?? { label: status || 'Sin estado', tone: 'neutral' as Tone };

const CONFIRMED = ['scheduled', 'confirmed', 'converted'];
const PENDING = ['pending', 'contacted'];

export const isConfirmed = (item: AgendaItem) => CONFIRMED.includes(item.status);
const isPending = (item: AgendaItem) => PENDING.includes(item.status);

export function matchesFilter(item: AgendaItem, filter: StatusFilter): boolean {
  if (filter === 'confirmed') return isConfirmed(item);
  if (filter === 'pending') return isPending(item);
  return true;
}

/** Citas y solicitudes en una sola lista, de la más reciente a la más antigua. */
export function buildAgendaItems(
  appointments: AppointmentRecord[],
  storeRequests: any[]
): AgendaItem[] {
  // Una solicitud que ya tiene cita se muestra una sola vez, como cita.
  const leadsWithAppointment = new Set(appointments.map((appointment) => appointment.leadId));

  const fromAppointments = appointments.map((appointment): AgendaItem => {
    const slot = typeof appointment.slotId === 'object' ? appointment.slotId : undefined;
    return {
      id: appointment._id,
      source: 'appointment',
      name: appointment.storeName,
      contact: appointment.contactName,
      date: appointment.scheduledAt || slot?.date || appointment.createdAt,
      time: slot?.time || '',
      status: appointment.status,
      link: appointment.meetingLink,
      scheduledAt: appointment.scheduledAt,
      phone: appointment.phoneNumber,
      email: appointment.contactEmail,
      city: appointment.city,
      zipCode: appointment.zipCode,
      businessType: appointment.businessType,
      estimatedVolume: appointment.estimatedMonthlyMessages,
    };
  });

  const fromRequests = storeRequests
    .filter((request) => !leadsWithAppointment.has(request._id))
    .map(
      (request): AgendaItem => ({
        id: request._id,
        source: 'store-request',
        name: request.storeName,
        contact: request.contactName,
        date: request.demoDate || request.createdAt,
        time: request.demoTimeSlot || '',
        status: request.status,
        link: request.meetingLink,
        phone: request.phoneNumber,
        email: request.contactEmail,
        city: request.city,
        zipCode: request.zipCode,
        // Sin rubro el dashboard de audiencia lo tiene que adivinar por el nombre.
        businessType: request.businessType || 'unknown',
        estimatedVolume: request.estimatedMonthlyMessages,
      })
    );

  return [...fromAppointments, ...fromRequests].sort(
    (a, b) => toTimestamp(b.date, b.time) - toTimestamp(a.date, a.time)
  );
}

/** El panel abierto guarda su copia de la cita: se le aplica lo que devolvió el servidor. */
export function withReschedule(item: AgendaItem, updated: any): AgendaItem {
  if (!updated) return item;
  const shared = {
    link: updated.meetingLink ?? item.link,
    status: updated.status ?? item.status,
  };
  if (item.source === 'store-request') {
    return {
      ...item,
      ...shared,
      date: updated.demoDate || item.date,
      time: updated.demoTimeSlot || item.time,
    };
  }
  if (item.id !== updated._id) return item;
  return {
    ...item,
    ...shared,
    date: updated.scheduledAt || item.date,
    time: updated.scheduledAt ? format(new Date(updated.scheduledAt), 'HH:mm') : item.time,
    scheduledAt: updated.scheduledAt,
  };
}

export const availableSlots = (slots: Slot[]) =>
  slots
    .filter((slot) => slot.available)
    .sort((a, b) => toTimestamp(a.date, a.time) - toTimestamp(b.date, b.time));

export function summarize(items: AgendaItem[], slots: Slot[]) {
  const confirmed = items.filter(isConfirmed);
  return {
    today: confirmed.filter((item) => isOnToday(item.date)).length,
    confirmed: confirmed.length,
    pending: items.filter(isPending).length,
    freeSlots: slots.filter((slot) => slot.available).length,
  };
}
