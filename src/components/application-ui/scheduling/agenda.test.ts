import {
  formatDay,
  formatSlotRange,
  formatTime,
  formatWeekday,
  hasPassed,
  timeInputValue,
  withMeridiem,
} from './agenda-dates';
import {
  availableSlots,
  buildAgendaItems,
  matchesFilter,
  statusMeta,
  summarize,
  withReschedule,
} from './agenda-model';

const appointment = (over: Record<string, unknown> = {}): any => ({
  _id: 'a1',
  slotId: { _id: 's1', date: '2026-01-12', time: '15:00', available: false },
  leadId: 'lead-1',
  storeName: 'La Bodega',
  contactName: 'Ana',
  status: 'scheduled',
  meetingLink: 'https://meet.example/abc',
  createdAt: '2026-01-01T10:00:00.000Z',
  ...over,
});

const request = (over: Record<string, unknown> = {}): any => ({
  _id: 'lead-2',
  storeName: 'Super Uno',
  contactName: 'Luis',
  status: 'pending',
  demoDate: '2026-02-03',
  demoTimeSlot: '09:30',
  createdAt: '2026-01-02T10:00:00.000Z',
  ...over,
});

describe('fechas de la agenda', () => {
  it('escribe el día y la hora como se leen en español', () => {
    expect(formatDay('2026-01-12')).toBe('12 de enero de 2026');
    expect(formatWeekday('2026-01-12')).toBe('Lunes 12 de enero de 2026');
    expect(formatDay(undefined)).toBe('Sin fecha');
    expect(formatTime('15:00')).toBe('3:00 PM');
    expect(formatTime('00:05')).toBe('12:05 AM');
    expect(formatTime('')).toBe('Hora por definir');
    expect(formatSlotRange('09:00')).toBe('9:00 AM a 10:00 AM');
  });

  it('pasa una hora de la mañana a la tarde y de vuelta', () => {
    expect(withMeridiem('09:15', 'PM')).toBe('21:15');
    expect(withMeridiem('21:15', 'AM')).toBe('09:15');
    expect(withMeridiem('12:00', 'AM')).toBe('00:00');
    expect(withMeridiem('00:00', 'PM')).toBe('12:00');
    expect(withMeridiem('', 'PM')).toBe('');
  });

  it('hoy todavía cuenta aunque la hora ya haya pasado', () => {
    const today = new Date();
    const day = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    expect(hasPassed(day, '00:00')).toBe(false);
    expect(hasPassed('2020-01-01', '10:00')).toBe(true);
    expect(hasPassed('2999-01-01', '')).toBe(false);
    expect(hasPassed(undefined, '')).toBe(true);
  });

  it('saca la hora de la cita o, si no hay, la del horario', () => {
    expect(timeInputValue(undefined, '09:30:00')).toBe('09:30');
    expect(timeInputValue(undefined, '')).toBe('');
  });
});

describe('lista de la agenda', () => {
  it('junta citas y solicitudes, sin repetir la solicitud que ya tiene cita', () => {
    const items = buildAgendaItems(
      [appointment()],
      [request(), request({ _id: 'lead-1', storeName: 'Repetida' })]
    );

    expect(items.map((item) => item.name)).toEqual(['Super Uno', 'La Bodega']);
    expect(items[0]).toMatchObject({ source: 'store-request', time: '09:30', businessType: 'unknown' });
    expect(items[1]).toMatchObject({ source: 'appointment', date: '2026-01-12', time: '15:00' });
  });

  it('filtra por confirmadas y por confirmar', () => {
    const [pending, confirmed] = buildAgendaItems([appointment()], [request()]);

    expect(matchesFilter(confirmed, 'confirmed')).toBe(true);
    expect(matchesFilter(confirmed, 'pending')).toBe(false);
    expect(matchesFilter(pending, 'pending')).toBe(true);
    expect(matchesFilter(pending, 'all')).toBe(true);
  });

  it('nombra los estados en español y deja pasar los que no conoce', () => {
    expect(statusMeta('pending')).toEqual({ label: 'Por confirmar', tone: 'warning' });
    expect(statusMeta('algo-nuevo')).toEqual({ label: 'algo-nuevo', tone: 'neutral' });
    expect(statusMeta(undefined).label).toBe('Sin estado');
  });

  it('cuenta el resumen y ordena los horarios libres', () => {
    const slots: any[] = [
      { _id: 's2', date: '2026-03-02', time: '10:00', available: true },
      { _id: 's1', date: '2026-03-01', time: '16:00', available: true },
      { _id: 's3', date: '2026-03-01', time: '09:00', available: false },
    ];
    const items = buildAgendaItems([appointment()], [request()]);

    expect(summarize(items, slots)).toEqual({ today: 0, confirmed: 1, pending: 1, freeSlots: 2 });
    expect(availableSlots(slots).map((slot) => slot._id)).toEqual(['s1', 's2']);
  });

  it('aplica al panel abierto lo que devolvió el servidor al cambiar la fecha', () => {
    const [lead, cita] = buildAgendaItems([appointment()], [request()]);

    expect(withReschedule(lead, { demoDate: '2026-02-10', demoTimeSlot: '11:00' })).toMatchObject({
      date: '2026-02-10',
      time: '11:00',
      status: 'pending',
    });
    // Una respuesta de otra cita no toca la que está abierta.
    expect(withReschedule(cita, { _id: 'otra', scheduledAt: '2026-05-01T10:00:00' })).toBe(cita);
    expect(
      withReschedule(cita, { _id: 'a1', scheduledAt: '2026-05-01T10:00:00', status: 'scheduled' })
    ).toMatchObject({ date: '2026-05-01T10:00:00', time: '10:00' });
  });
});
