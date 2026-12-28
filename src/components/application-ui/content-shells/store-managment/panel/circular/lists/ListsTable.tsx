'use client';

import type { AdminShoppingList } from '@/services/shopping-lists.service';
import {
  Box,
  LinearProgress,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
} from '@mui/material';
import { designTable, numCell } from '../customers/table-style';
import ListRow, { type ListRowActions } from './ListRow';

/** Las cinco columnas del diseño; la sexta (sin título) son las acciones de la fila. */
const COLUMNS: ReadonlyArray<{ label: string; width: string; right?: boolean }> = [
  { label: 'Cliente', width: '30%' },
  { label: 'Estado', width: '15%' },
  { label: 'Productos', width: '12%', right: true },
  { label: 'Puntos', width: '10%', right: true },
  { label: 'Vence', width: '18%' },
];

export default function ListsTable({
  items,
  busy,
  extending,
  ...actions
}: ListRowActions & {
  items: AdminShoppingList[];
  /** Refrescando (cambio de página o de búsqueda): barra fina, la tabla no desaparece. */
  busy: boolean;
  /** QR de la lista a la que se le está dando más tiempo. */
  extending: string | null;
}) {
  return (
    <Box sx={{ overflowX: 'auto', position: 'relative' }}>
      {busy && (
        <LinearProgress
          sx={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, zIndex: 1 }}
        />
      )}
      <Table sx={{ ...designTable, minWidth: 700 }}>
        <TableHead>
          <TableRow>
            {COLUMNS.map((c) => (
              <TableCell
                key={c.label}
                scope="col"
                sx={{ width: c.width, ...(c.right ? numCell : {}) }}
              >
                {c.label}
              </TableCell>
            ))}
            <TableCell
              scope="col"
              sx={{ width: '15%' }}
            >
              <Box
                component="span"
                sx={{
                  position: 'absolute',
                  width: 1,
                  height: 1,
                  overflow: 'hidden',
                  clipPath: 'inset(50%)',
                }}
              >
                Acciones
              </Box>
            </TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {items.map((l) => (
            <ListRow
              key={l._id}
              list={l}
              extending={extending === l.qrCode}
              {...actions}
            />
          ))}
        </TableBody>
      </Table>
    </Box>
  );
}
