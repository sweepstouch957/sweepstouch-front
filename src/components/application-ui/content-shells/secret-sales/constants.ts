import type { SecretSale } from '@/services/secret-sale.service';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

export type SaleStatus = 'active' | 'scheduled' | 'expired' | 'paused';

/** Lo que se elige en el filtro: un estado o todas. */
export type SaleFilter = 'all' | SaleStatus;

/**
 * El estado no se guarda: se deriva de las fechas. Guardarlo obligaría a un cron
 * que lo actualice y a que alguien se acuerde de mirarlo — la fecha ya lo dice.
 */
export function saleStatus(sale: SecretSale, now = new Date()): SaleStatus {
  if (!sale.isActive) return 'paused';
  if (new Date(sale.endDate) < now) return 'expired';
  if (new Date(sale.startDate) > now) return 'scheduled';
  return 'active';
}

/** Los estados con las palabras de la pantalla y el tono de su píldora. */
export const SALE_STATUSES: ReadonlyArray<{
  value: SaleStatus;
  label: string;
  plural: string;
  tone: 'success' | 'info' | 'neutral' | 'warning';
}> = [
  { value: 'active', label: 'Vigente', plural: 'Vigentes', tone: 'success' },
  { value: 'scheduled', label: 'Programada', plural: 'Programadas', tone: 'info' },
  { value: 'expired', label: 'Vencida', plural: 'Vencidas', tone: 'neutral' },
  { value: 'paused', label: 'Pausada', plural: 'Pausadas', tone: 'warning' },
];

export const statusMeta = (status: SaleStatus) =>
  SALE_STATUSES.find((s) => s.value === status) ?? SALE_STATUSES[0];

/** Días que faltan para el vencimiento. Negativo = ya venció. */
export function daysLeft(endDate: string, now = new Date()): number {
  const ms = new Date(endDate).getTime() - now.getTime();
  return Math.ceil(ms / (1000 * 60 * 60 * 24));
}

/** "Vence en 5 días", sólo mientras está vigente; el resto no lleva aviso. */
export function expiryHint(sale: SecretSale, now = new Date()): string {
  if (saleStatus(sale, now) !== 'active') return '';
  const left = daysLeft(sale.endDate, now);
  return left <= 1 ? 'Vence en menos de un día' : `Vence en ${left} días`;
}

/** Cuántas ventas hay en cada estado y cuántas personas dejaron sus datos en total. */
export function saleCounts(sales: SecretSale[], now = new Date()) {
  const counts = { active: 0, scheduled: 0, expired: 0, paused: 0, people: 0 };
  for (const sale of sales) {
    counts[saleStatus(sale, now)] += 1;
    counts.people += sale.leadCount ?? 0;
  }
  return counts;
}

/** Las ventas que pasan el buscador (por título) y el filtro de estado. */
export function filterSales(
  sales: SecretSale[],
  { search, status }: { search: string; status: SaleFilter },
  now = new Date()
): SecretSale[] {
  const term = search.trim().toLowerCase();
  return sales.filter(
    (sale) =>
      (status === 'all' || saleStatus(sale, now) === status) &&
      (!term || sale.title.toLowerCase().includes(term))
  );
}

/** "1 persona", "12 personas". */
export const peopleLabel = (count: number) => (count === 1 ? '1 persona' : `${count} personas`);

/** "12 de dic de 2026, 3:45 PM". */
export const friendlyDateTime = (iso: string) =>
  format(new Date(iso), "d 'de' MMM 'de' yyyy, h:mm a", { locale: es });

/** (305) 555-0123 a partir del E.164 que guarda el backend. */
export function formatUsPhone(e164: string): string {
  const d = (e164 || '').replace(/\D/g, '').slice(-10);
  if (d.length !== 10) return e164;
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
}
