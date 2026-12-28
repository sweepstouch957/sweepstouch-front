/** Rangos de fechas "YYYY-MM-DD" (se comparan como texto: el formato ordena igual). */

/** Las dos fechas puestas y el fin no antes del inicio. */
export const validRange = (start?: string, end?: string) => !!start && !!end && end >= start;

/** Las dos fechas puestas y el fin antes del inicio (vacío no es error todavía). */
export const isBadRange = (start?: string, end?: string) => !!start && !!end && end < start;

/* ── Día de la tienda: hora del Este (Nueva York), con horario de verano ── */

const NY = 'America/New_York';
const nyDayFmt = new Intl.DateTimeFormat('en-CA', {
  timeZone: NY,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
const nyHourFmt = new Intl.DateTimeFormat('en-US', {
  timeZone: NY,
  hour: 'numeric',
  hourCycle: 'h23',
});

/** Instante → "YYYY-MM-DD" del día que es en Nueva York (lo que muestra un <input type=date>). */
export const dayInNY = (at: Date | string | number) => nyDayFmt.format(new Date(at));

/**
 * "YYYY-MM-DD" → ISO de las 00:00 de ese día en Nueva York: 05:00 UTC en invierno (EST) y
 * 04:00 UTC en verano (EDT). Con el desfase fijo de verano, en invierno el día arrancaba una
 * hora antes (23:00 del día anterior) y la fecha se mostraba un día corrida.
 */
export function nyDayStart(day: string) {
  const winter = Date.parse(`${day}T05:00:00.000Z`);
  // A esa hora en Nueva York son las 00 (invierno) o la 01 (verano): se resta lo que sobre.
  const hour = Number(nyHourFmt.format(winter));
  return new Date(winter - hour * 3_600_000).toISOString();
}
