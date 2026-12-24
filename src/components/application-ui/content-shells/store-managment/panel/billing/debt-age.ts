import { parseDay, roundMoney } from './utils/billingFormatters';

/** Una factura que todavía se debe: cuánto falta y de qué día es. */
export type OpenDebt = { amount: number; date?: string | null };

export type DebtTone = 'success' | 'info' | 'warning' | 'error';

/** Las cuatro edades de la deuda que muestra el resumen, de la más nueva a la más vieja. */
export const DEBT_AGES: ReadonlyArray<{ label: string; tone: DebtTone }> = [
  { label: '1 semana', tone: 'success' },
  { label: '2 semanas', tone: 'info' },
  { label: '3 semanas', tone: 'warning' },
  { label: '4 semanas o más', tone: 'error' },
];

const DAY_MS = 86_400_000;

/** Días de calendario desde esa fecha hasta hoy. `null` si la fecha no sirve. */
export function daysAgo(iso: string | null | undefined, now = new Date()): number | null {
  if (!iso) return null;
  const d = parseDay(iso);
  if (Number.isNaN(d.getTime())) return null;
  const then = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.max(0, Math.round((today - then) / DAY_MS));
}

/** En qué semana va: del día 1 al 7 es la primera, del 8 al 14 la segunda… */
const weekOf = (days: number) => Math.max(1, Math.ceil(days / 7));

const weeks = (n: number) => `${n} ${n === 1 ? 'semana' : 'semanas'}`;

/**
 * Reparte lo que se debe por la edad de cada factura. Una factura sin fecha cuenta como
 * de esta semana: no hay con qué decir que es vieja.
 */
export function debtByAge(debts: OpenDebt[], now = new Date()) {
  const amounts = DEBT_AGES.map(() => 0);
  let oldestDays: number | null = null;

  for (const debt of debts) {
    if (!(debt.amount > 0)) continue;
    const days = daysAgo(debt.date, now) ?? 0;
    const slot = Math.min(DEBT_AGES.length, weekOf(days)) - 1;
    amounts[slot] = roundMoney(amounts[slot] + debt.amount);
    oldestDays = Math.max(oldestDays ?? 0, days);
  }

  return {
    amounts,
    total: roundMoney(amounts.reduce((sum, n) => sum + n, 0)),
    /** "5 semanas", o `null` si no hay nada abierto. */
    oldest: oldestDays == null ? null : weeks(weekOf(oldestDays)),
  };
}

/** El atraso (días pasados del vencimiento) dicho en semanas, como lo dice cobranza. */
export function overdueLabel(days: number): { label: string; tone: DebtTone } {
  if (!(days > 0)) return { label: 'Al día', tone: 'success' };
  const week = weekOf(days);
  return week >= 4
    ? { label: 'Atraso: 4+ semanas', tone: 'error' }
    : { label: `Atraso: ${weeks(week)}`, tone: 'warning' };
}

/** "hace 12 min": cuánto hace que se trajo un dato. */
export function sinceLabel(timestamp: number, now = Date.now()): string {
  const minutes = Math.floor(Math.max(0, now - timestamp) / 60_000);
  if (minutes < 1) return 'hace un momento';
  if (minutes < 60) return `hace ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `hace ${hours} h`;
  const days = Math.floor(hours / 24);
  return `hace ${days} ${days === 1 ? 'día' : 'días'}`;
}
