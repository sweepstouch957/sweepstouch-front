const NY = 'America/New_York';

/** Hora de Nueva York (la que usa el listado y el scheduler) de un instante. */
export const nyTime = (d: Date | string) =>
  new Date(d).toLocaleString('es', {
    timeZone: NY,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });

/**
 * Instante en que en Nueva York son las `hour`:00 de hoy (+ `addDays`).
 * ponytail: usa el desfase de AHORA; si entre hoy y ese día cambia el horario de verano
 * queda corrido una hora (2 días al año). El selector muestra la hora NY resultante.
 */
export const nyDateAt = (hour: number, addDays = 0) => {
  const now = new Date();
  const nyClock = new Date(now.toLocaleString('en-US', { timeZone: NY }));
  const offset = now.getTime() - nyClock.getTime();
  nyClock.setDate(nyClock.getDate() + addDays);
  nyClock.setHours(hour, 0, 0, 0);
  return new Date(nyClock.getTime() + offset);
};
