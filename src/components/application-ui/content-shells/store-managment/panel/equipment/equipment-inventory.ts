import type { EquipmentItem, MaterialItem, UpdateStoreBody } from '@/services/store.service';
import { materialCatalog, printerCatalog, type InventorySection } from './equipment-catalog';

/** Lo guardado trae campos que el tipo del service no lista (descripción, IMEIs de tablets). */
export type StoredEquipment = EquipmentItem & { description?: string; imei?: string[] };

/** Fila del formulario de inventario: una impresora o un material. */
export interface InventoryRow {
  id: string;
  name: string;
  /** Descripción (impresoras) o material (materiales). */
  detail?: string;
  price: number;
  qty: number;
  /** Sólo materiales: marcado para la tienda. En impresoras manda la cantidad. */
  checked: boolean;
  image?: string;
}

export const SECTION_LABEL: Record<InventorySection, string> = {
  printers: 'Impresoras',
  materials: 'Materiales',
};

/** Equipo guardado como arreglo o, en tiendas viejas, como `{ tablets, printers }`. */
export function normalizeEquipment(raw: unknown): StoredEquipment[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw as StoredEquipment[];
  const legacy = raw as { tablets?: StoredEquipment[]; printers?: StoredEquipment[] };
  const tablets = (legacy.tablets ?? []).map((t) => ({
    ...t,
    type: 'tablet' as const,
    imei: Array.isArray(t.imei) ? t.imei : [],
  }));
  const printers = (legacy.printers ?? []).map((p) => ({ ...p, type: 'printer' as const }));
  return [...tablets, ...printers];
}

const lineTotal = (item: { qty?: number; price?: number }) => (item.qty ?? 0) * (item.price ?? 0);
export const sumTotal = (items: { qty?: number; price?: number }[]) =>
  items.reduce((sum, item) => sum + lineTotal(item), 0);

export const isPrinter = (item: StoredEquipment) => item.type === 'printer';

/* ─── Guardado → tabla «Inventario entregado» ─────────────────────────────── */

/** Una línea de la tabla: lo que la tienda tiene, cuánto y cuánto vale en total. */
export interface DeliveredRow {
  key: string;
  name: string;
  /** Dato de apoyo bajo el nombre (el material del póster, por ejemplo). */
  detail?: string;
  kind: 'Impresora' | 'Material';
  qty: number;
  value: number;
}

/** Sólo lo que de verdad está en la tienda: una impresora en cero no se lista. */
export function deliveredRows(printers: StoredEquipment[], materials: MaterialItem[]): DeliveredRow[] {
  const fromPrinters = printers
    .filter((p) => (p.qty ?? 0) > 0)
    .map((p): DeliveredRow => ({
      key: `printer-${p.id}`,
      name: p.label ?? p.id,
      detail: p.description,
      kind: 'Impresora',
      qty: p.qty,
      value: lineTotal(p),
    }));
  const fromMaterials = materials.map((m): DeliveredRow => ({
    key: `material-${m.id}`,
    name: m.name,
    // El catálogo usa «—» para lo que no tiene material (delivery, setup).
    detail: m.material && m.material !== '—' ? m.material : undefined,
    kind: 'Material',
    qty: m.qty ?? 0,
    value: lineTotal(m),
  }));
  return [...fromPrinters, ...fromMaterials];
}

/* ─── Guardado → formulario ───────────────────────────────────────────────── */

/** Catálogo + lo guardado. Lo guardado conserva su nombre y precio, esté o no en el catálogo. */
export function printerRows(equipment: StoredEquipment[]): InventoryRow[] {
  const stored = equipment.filter(isPrinter);
  const fromCatalog = printerCatalog.map((c) => {
    const saved = stored.find((p) => p.id === c.id);
    const qty = saved?.qty ?? 0;
    return {
      id: c.id,
      name: saved?.label ?? c.label,
      detail: saved?.description ?? c.description,
      price: saved?.price ?? c.price,
      qty,
      checked: qty > 0,
      image: c.image,
    };
  });
  const offCatalog = stored
    .filter((p) => !printerCatalog.some((c) => c.id === p.id))
    .map((p) => ({
      id: p.id,
      name: p.label ?? p.id,
      detail: p.description,
      price: p.price ?? 0,
      qty: p.qty ?? 0,
      checked: (p.qty ?? 0) > 0,
    }));
  return [...fromCatalog, ...offCatalog];
}

export function materialRows(materials: MaterialItem[]): InventoryRow[] {
  const toRow = (m: MaterialItem): InventoryRow => ({
    id: m.id,
    name: m.name,
    detail: m.material,
    price: m.price ?? 0,
    qty: m.qty ?? 0,
    checked: true,
  });
  const fromCatalog = materialCatalog.map((c) => {
    const saved = materials.find((m) => m.id === c.id);
    return saved
      ? toRow(saved)
      : { id: c.id, name: c.name, detail: c.material, price: c.price, qty: 0, checked: false };
  });
  const offCatalog = materials.filter((m) => !materialCatalog.some((c) => c.id === m.id)).map(toRow);
  return [...fromCatalog, ...offCatalog];
}

/** Total de lo que quedaría guardado con estas filas. */
export const rowsTotal = (section: InventorySection, rows: InventoryRow[]) =>
  sumTotal(rows.filter((r) => r.qty > 0 && (section === 'printers' || r.checked)));

/* ─── Formulario → guardado ───────────────────────────────────────────────── */

function applyPrinterRows(equipment: StoredEquipment[], rows: InventoryRow[]): StoredEquipment[] {
  // Tablets y cualquier otro equipo guardado no se tocan desde esta sección.
  const others = equipment.filter((e) => !isPrinter(e));
  const printers = rows
    .filter((r) => r.qty > 0)
    .map((r): StoredEquipment => {
      const saved = equipment.find((e) => isPrinter(e) && e.id === r.id);
      return saved
        ? { ...saved, qty: r.qty }
        : { id: r.id, label: r.name, description: r.detail, price: r.price, qty: r.qty, type: 'printer' };
    });
  return [...others, ...printers];
}

function applyMaterialRows(materials: MaterialItem[], rows: InventoryRow[]): MaterialItem[] {
  return rows
    .filter((r) => r.checked && r.qty > 0)
    .map((r) => {
      const saved = materials.find((m) => m.id === r.id);
      return saved
        ? { ...saved, qty: r.qty }
        : { id: r.id, name: r.name, material: r.detail ?? '', price: r.price, qty: r.qty };
    });
}

/** Cuerpo del PATCH /store/:id: sólo cambia la sección editada; los totales se recalculan. */
export function buildInventoryPatch(
  section: InventorySection,
  equipment: StoredEquipment[],
  materials: MaterialItem[],
  rows: InventoryRow[]
): Pick<UpdateStoreBody, 'equipment' | 'materials' | 'equipmentTotal' | 'sectionBTotal' | 'grandTotal'> {
  const nextEquipment = section === 'printers' ? applyPrinterRows(equipment, rows) : equipment;
  const nextMaterials = section === 'materials' ? applyMaterialRows(materials, rows) : materials;
  const equipmentTotal = sumTotal(nextEquipment);
  const sectionBTotal = sumTotal(nextMaterials);
  return {
    equipment: nextEquipment,
    materials: nextMaterials,
    equipmentTotal,
    sectionBTotal,
    grandTotal: equipmentTotal + sectionBTotal,
  };
}
