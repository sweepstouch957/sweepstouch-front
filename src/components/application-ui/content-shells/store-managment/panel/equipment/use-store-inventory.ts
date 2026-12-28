import { useMemo } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { updateStorePatch, type Store } from '@/services/store.service';
import { apiErrorMessage } from '@/utils/api-error';
import type { InventorySection } from './equipment-catalog';
import {
  buildInventoryPatch, isPrinter, normalizeEquipment, sumTotal, type InventoryRow,
} from './equipment-inventory';

const SAVED_MESSAGE: Record<InventorySection, string> = {
  printers: 'Impresoras actualizadas',
  materials: 'Materiales actualizados',
};

/** Inventario físico de la tienda (impresoras y materiales) y su guardado. */
export function useStoreInventory(store: Store, storeId: string) {
  const qc = useQueryClient();

  const equipment = useMemo(() => normalizeEquipment(store.equipment), [store.equipment]);
  const materials = useMemo(
    () => (Array.isArray(store.materials) ? store.materials : []),
    [store.materials]
  );
  const printers = useMemo(() => equipment.filter(isPrinter), [equipment]);

  const save = useMutation({
    mutationFn: ({ section, rows }: { section: InventorySection; rows: InventoryRow[] }) =>
      updateStorePatch(storeId, buildInventoryPatch(section, equipment, materials, rows)),
    onSuccess: (_data, { section }) => {
      qc.invalidateQueries({ queryKey: ['store', storeId] });
      toast.success(SAVED_MESSAGE[section]);
    },
    onError: (err) => toast.error(apiErrorMessage(err, 'No se pudo guardar el inventario')),
  });

  return {
    equipment,
    materials,
    printers,
    printerTotal: sumTotal(printers),
    materialsTotal: sumTotal(materials),
    save,
  };
}
