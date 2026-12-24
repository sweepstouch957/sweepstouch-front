'use client';

import * as React from 'react';
import { Box, Chip, Divider, Grid, Stack, Typography, useTheme } from '@mui/material';
import { Inventory2Outlined, PrintRounded } from '@mui/icons-material';
import type { Store } from '@/services/store.service';
import { EquipmentCard } from './EquipmentCard';
import { EquipmentSectionModal } from './EquipmentSectionModal';
import type { InventorySection } from './equipment-catalog';
import { materialRows, printerRows, SECTION_LABEL } from './equipment-inventory';
import { KioskTabletPanel } from './KioskTabletPanel';
import { useStoreInventory } from './use-store-inventory';

interface Props {
  store: Store;
  storeId: string;
}

/** Sección «Tablets y equipos»: control remoto de tablets + inventario físico. */
export function StoreEquipmentPanel({ store, storeId }: Props) {
  const theme = useTheme();
  const [openSection, setOpenSection] = React.useState<InventorySection | null>(null);
  const { equipment, materials, printers, printerTotal, materialsTotal, save } = useStoreInventory(store, storeId);

  const printerItems = React.useMemo(
    () =>
      printers
        .filter((p) => (p.qty ?? 0) > 0)
        .map((p) => ({ label: p.label ?? p.id, qty: p.qty, detail: `$${p.price}` })),
    [printers]
  );
  const materialItems = React.useMemo(
    () => materials.map((m) => ({ label: m.name, qty: m.qty, detail: m.material })),
    [materials]
  );
  // El total es el de las dos tarjetas que se ven (impresoras + materiales).
  const total = printerTotal + materialsTotal;

  const cards = [
    { section: 'printers', icon: <PrintRounded sx={{ fontSize: 22 }} />, role: 'info', items: printerItems, total: printerTotal },
    { section: 'materials', icon: <Inventory2Outlined sx={{ fontSize: 22 }} />, role: 'success', items: materialItems, total: materialsTotal },
  ] as const;

  return (
    <Box p={{ xs: 2, md: 3 }}>
      <KioskTabletPanel storeId={storeId}
slug={store.slug}
alias={store.kioskTag} />

      <Divider sx={{ my: 3 }} />

      <Stack direction="row"
alignItems="center"
justifyContent="space-between"
mb={2}
flexWrap="wrap"
gap={1}>
        <Box>
          <Typography variant="subtitle2"
fontWeight={800}>Inventario físico</Typography>
          <Typography variant="caption"
color="text.secondary">Impresoras y materiales de la tienda</Typography>
        </Box>
        {total > 0 && (
          <Chip
            label={`Total $${total.toLocaleString('es')}`}
            variant="outlined"
size="small"
            sx={{ fontWeight: 700, fontSize: 11, borderRadius: 99 }}
          />
        )}
      </Stack>

      <Grid container
spacing={2}>
        {cards.map((card) => (
          <Grid item
xs={12}
sm={6}
key={card.section}>
            <EquipmentCard
              icon={card.icon}
              label={SECTION_LABEL[card.section]}
              accent={theme.palette[card.role].main}
              gradient={`linear-gradient(135deg, ${theme.palette[card.role].dark}, ${theme.palette[card.role].main})`}
              items={card.items}
              total={card.total}
              onClick={() => setOpenSection(card.section)}
            />
          </Grid>
        ))}
      </Grid>

      {/* Se monta al abrir: el formulario arranca con lo guardado, sin `reset`. */}
      {openSection && (
        <EquipmentSectionModal
          section={openSection}
          defaultRows={openSection === 'printers' ? printerRows(equipment) : materialRows(materials)}
          saving={save.isPending}
          onSubmit={(rows) =>
            save.mutate({ section: openSection, rows }, { onSuccess: () => setOpenSection(null) })
          }
          onClose={() => setOpenSection(null)}
        />
      )}
    </Box>
  );
}
