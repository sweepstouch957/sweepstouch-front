/** Lo que registró una tienda en el sorteo (el service lo entrega sin tipar). */
export type StoreMetric = {
  storeId: string;
  storeName?: string;
  storeType?: string;
  /** Personas registradas. */
  totalRegistrations?: number;
  /** Boletos entregados: una persona puede tener varios. */
  totalParticipations?: number;
  newNumbers?: number;
  existingNumbers?: number;
};

const SUMMED = [
  'totalRegistrations',
  'totalParticipations',
  'newNumbers',
  'existingNumbers',
] as const;

/** Una fila por tienda: el backend puede repetirla si el registro trae varias tiendas. */
export function mergeStores(rows: StoreMetric[]): StoreMetric[] {
  const byId = new Map<string, StoreMetric>();
  rows.forEach((row) => {
    const key = String(row.storeId);
    const known = byId.get(key);
    if (!known) {
      byId.set(key, { ...row });
      return;
    }
    SUMMED.forEach((field) => {
      known[field] = (known[field] || 0) + (row[field] || 0);
    });
  });
  return [...byId.values()];
}

export type StoreOrder = 'totalParticipations' | 'newNumbers';

export const ORDER_CHOICES: { value: StoreOrder; label: string }[] = [
  { value: 'totalParticipations', label: 'Más boletos primero' },
  { value: 'newNumbers', label: 'Más clientes nuevos primero' },
];

export const sumOf = (stores: StoreMetric[], field: StoreOrder) =>
  stores.reduce((sum, s) => sum + (s[field] || 0), 0);

export const sortStores = (stores: StoreMetric[], by: StoreOrder) =>
  [...stores].sort((a, b) => (b[by] || 0) - (a[by] || 0));
