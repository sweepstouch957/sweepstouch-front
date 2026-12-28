'use client';

import * as React from 'react';
import type { Store } from '@/services/store.service';
import { EquipmentSectionModal } from './EquipmentSectionModal';
import type { InventorySection } from './equipment-catalog';
import { deliveredRows, materialRows, printerRows } from './equipment-inventory';
import { InventoryTable } from './InventoryTable';
import { KioskTabletPanel } from './KioskTabletPanel';
import { useStoreInventory } from './use-store-inventory';

interface Props {
  store: Store;
  storeId: string;
}

/** Sección «Tablets y equipos»: control remoto de tablets + inventario entregado. */
export function StoreEquipmentPanel({ store, storeId }: Props) {
  const [openSection, setOpenSection] = React.useState<InventorySection | null>(null);
  const { equipment, materials, printers, printerTotal, materialsTotal, save } = useStoreInventory(store, storeId);

  const rows = React.useMemo(() => deliveredRows(printers, materials), [printers, materials]);

  return (
    <>
      <KioskTabletPanel
        storeId={storeId}
        slug={store.slug}
        alias={store.kioskTag}
      >
        <InventoryTable
          rows={rows}
          // El total es el de lo que se ve en la tabla (impresoras + materiales).
          total={printerTotal + materialsTotal}
          onEdit={setOpenSection}
        />
      </KioskTabletPanel>

      {/* Se monta al abrir: el formulario arranca con lo guardado, sin `reset`. */}
      {openSection && (
        <EquipmentSectionModal
          section={openSection}
          defaultRows={openSection === 'printers' ? printerRows(equipment) : materialRows(materials)}
          saving={save.isPending}
          onSubmit={(edited) =>
            save.mutate({ section: openSection, rows: edited }, { onSuccess: () => setOpenSection(null) })
          }
          onClose={() => setOpenSection(null)}
        />
      )}
    </>
  );
}
