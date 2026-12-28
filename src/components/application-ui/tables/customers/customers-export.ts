import { listCashiers } from '@/services/cashier.service';
import { customerClient } from '@/services/customerService';
import { merchantService } from '@/services/merchant.service';
import { getStoreById } from '@/services/store.service';

/**
 * Exportación a PDF de los teléfonos del directorio. Sin React: el hook
 * `useCustomersExport` lo envuelve en una mutation.
 */
export type ExportKind = 'completa' | 'parcial';

const PAGE_SIZE = 500;
const MAX_PAGES = 2000; // tope de seguridad

function slugifyName(s?: string) {
  return (s || 'store')
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // sin acentos
    .replace(/[^\w\s-]/g, '') // sin caracteres raros
    .trim()
    .replace(/\s+/g, '_') // espacios -> _
    .toLowerCase();
}

const last10 = (p: string) => (p || '').replace(/\D/g, '').slice(-10);

/** Cambia los últimos 3 dígitos al azar, evitando caer en otro número que sí está en la base. */
function scrambleLastThreeDigits(input: string, taken: Set<string>): string {
  const idx: number[] = [];
  for (let i = 0; i < input.length; i++) if (/\d/.test(input[i])) idx.push(i);
  if (idx.length < 3) return input;
  const tail = idx.slice(-3);
  const chars = input.split('');
  let out = input;
  for (let tries = 0; tries < 50 && (out === input || taken.has(last10(out))); tries++) {
    const next = String(Math.floor(Math.random() * 1000)).padStart(3, '0');
    tail.forEach((pos, k) => {
      chars[pos] = next[k];
    });
    out = chars.join('');
  }
  return out;
}

/**
 * Base parcial: los números VIP (cajeras, dueño, contactos) salen reales siempre,
 * y se completa con reales al azar hasta el 20%; el resto lleva los últimos 3 dígitos cambiados.
 * Los VIP que no están en la base se agregan igual, para que el dueño reconozca los suyos.
 */
export function buildPartialBase(phones: string[], vipPhones: string[]): string[] {
  const vipByDigits = new Map(
    vipPhones.filter((p) => last10(p).length === 10).map((p) => [last10(p), p])
  );
  const vip = new Set(vipByDigits.keys());
  const inBase = new Set(phones.map(last10));
  const extra = [...vipByDigits].filter(([d]) => !inBase.has(d)).map(([, p]) => p);
  const all = [...phones, ...extra];
  const realTarget = Math.max(Math.round(all.length * 0.2), 0);
  const order = all.map((_, i) => i).sort(() => Math.random() - 0.5);
  const real = new Set(order.filter((i) => vip.has(last10(all[i]))));
  for (const i of order) {
    if (real.size >= realTarget) break;
    real.add(i);
  }
  const taken = new Set([...inBase, ...vip]);
  return order.map((i) => (real.has(i) ? all[i] : scrambleLastThreeDigits(all[i], taken)));
}

/** Agrupa una lista en filas de N columnas (rellena con ''). */
function toColumns(items: string[], columns: number): string[][] {
  const rows: string[][] = [];
  for (let i = 0; i < items.length; i += columns) {
    const slice = items.slice(i, i + columns);
    while (slice.length < columns) slice.push('');
    rows.push(slice);
  }
  return rows;
}

/** Todos los teléfonos de la tienda, página por página. */
async function fetchAllPhones(storeId: string): Promise<string[]> {
  let phones: string[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const res = await customerClient.getCustomersByStore(storeId, page, PAGE_SIZE);
    const rows = res?.data || [];
    phones = phones.concat(rows.map((c) => (c?.phoneNumber ?? '').toString()));
    if (!res?.total || phones.length >= res.total || rows.length === 0) break;
  }
  return phones;
}

async function savePdf(body: string[][], fileName: string) {
  const [{ jsPDF }, autoTableModule] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);
  const autoTable: any = (autoTableModule as any).default || autoTableModule;
  const doc = new jsPDF();
  autoTable(doc, { body, theme: 'plain', styles: { fontSize: 10, textColor: [0, 0, 0] } });
  doc.save(fileName);
}

/** Base completa: todos los teléfonos reales, una columna. */
async function exportFullBase(storeId: string, storeName?: string) {
  const phones = await fetchAllPhones(storeId);
  await savePdf(
    phones.map((p) => [p]),
    `customers_phones_${slugifyName(storeName) || storeId || 'store'}.pdf`
  );
}

/** Base parcial: 80% con los últimos 3 dígitos cambiados, 20% real (incluye los VIP). */
async function exportPartialBase(storeId: string, storeName?: string) {
  const [store, cashiers, phones] = await Promise.all([
    getStoreById(storeId),
    listCashiers({ storeId, limit: 200 }),
    fetchAllPhones(storeId),
  ]);
  // `owner` es el campo legacy del dueño; algunas tiendas todavía lo traen en vez de ownerId.
  const ownerIds: string[] = [store?.ownerId, (store as any)?.owner].filter(Boolean);
  const owners = await merchantService.getUsersByIds(ownerIds);
  const vip = [
    ...(cashiers?.data || []).map((c) => c.phoneNumber || c.phone || ''),
    ...owners.map((u) => u?.phoneNumber || ''),
    ...(store?.contactInfo || []).map((c) => c?.phone || ''),
  ];
  await savePdf(
    toColumns(buildPartialBase(phones, vip), 4),
    `customers_phones_parcial_${slugifyName(storeName) || storeId}.pdf`
  );
}

export function exportCustomersPdf(kind: ExportKind, storeId: string, storeName?: string) {
  return kind === 'completa'
    ? exportFullBase(storeId, storeName)
    : exportPartialBase(storeId, storeName);
}
