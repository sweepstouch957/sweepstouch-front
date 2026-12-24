'use client';

import * as React from 'react';
import { Box, Button, Menu, MenuItem, Typography } from '@mui/material';
import { EmptyBlock, kitButton, PanelCard } from '../../panel-kit';
import type { InventorySection } from './equipment-catalog';
import { SECTION_LABEL, type DeliveredRow } from './equipment-inventory';
import { tableSx } from './kiosk-parts';

const money = (value: number) => `$${value.toLocaleString('es')}`;

const SECTIONS: InventorySection[] = ['printers', 'materials'];

/** «Editar inventario»: impresoras y materiales se editan cada uno en su formulario. */
function EditInventoryButton({ onEdit }: { onEdit: (section: InventorySection) => void }) {
  const [anchor, setAnchor] = React.useState<HTMLElement | null>(null);
  const pick = (section: InventorySection) => {
    setAnchor(null);
    onEdit(section);
  };
  return (
    <>
      <Button
        aria-haspopup="menu"
        aria-expanded={Boolean(anchor)}
        onClick={(e) => setAnchor(e.currentTarget)}
        sx={kitButton.outline}
      >
        Editar inventario
      </Button>
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
      >
        {SECTIONS.map((section) => (
          <MenuItem
            key={section}
            onClick={() => pick(section)}
            sx={{ fontSize: 13.5 }}
          >
            {SECTION_LABEL[section]}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}

/** «Inventario entregado»: lo que Sweepstouch dejó en la tienda, en una tabla con su total. */
export function InventoryTable({
  rows,
  total,
  onEdit,
}: {
  rows: DeliveredRow[];
  /** Valor de todo lo entregado. */
  total: number;
  onEdit: (section: InventorySection) => void;
}) {
  const units = rows.reduce((sum, row) => sum + row.qty, 0);

  return (
    <PanelCard>
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 1.25,
          px: 2.25,
          py: 1.75,
          borderBottom: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Box sx={{ flex: '1 1 200px', minWidth: 0 }}>
          <Typography
            component="h2"
            sx={{ m: 0, fontSize: 14.5, fontWeight: 700 }}
          >
            Inventario entregado
          </Typography>
          <Typography sx={{ mt: 0.25, fontSize: 12.5, color: 'text.secondary' }}>
            Impresoras y materiales que Sweepstouch dejó en la tienda.
          </Typography>
        </Box>
        <EditInventoryButton onEdit={onEdit} />
      </Box>

      {rows.length === 0 ? (
        <EmptyBlock
          title="Aún no hay inventario registrado"
          hint="Usa «Editar inventario» para anotar las impresoras y los materiales."
        />
      ) : (
        <Box sx={{ overflowX: 'auto' }}>
          <Box
            component="table"
            sx={{ ...tableSx, minWidth: 520 }}
          >
            <thead>
              <tr>
                <th scope="col">Elemento</th>
                <th scope="col">Tipo</th>
                <th
                  scope="col"
                  className="num"
                >
                  Cantidad
                </th>
                <th
                  scope="col"
                  className="num"
                >
                  Valor
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.key}>
                  <th scope="row">
                    {row.name}
                    {row.detail && (
                      <Box
                        component="span"
                        sx={{ display: 'block', fontSize: 12, fontWeight: 400, color: 'text.secondary' }}
                      >
                        {row.detail}
                      </Box>
                    )}
                  </th>
                  <Box
                    component="td"
                    sx={{ color: 'text.secondary' }}
                  >
                    {row.kind}
                  </Box>
                  <td className="num">{row.qty}</td>
                  <td className="num">{money(row.value)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">Total entregado</th>
                <td />
                <td className="num">{units}</td>
                <td className="num">{money(total)}</td>
              </tr>
            </tfoot>
          </Box>
        </Box>
      )}
    </PanelCard>
  );
}
