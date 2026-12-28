'use client';

import {
  PanelCard,
  SectionHeader,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { PurchasesResponse } from '@/services/shopping-lists.service';
import { Box, Table, TableBody, TableCell, TableHead, TableRow } from '@mui/material';
import { designTable, numCell } from '../customers/table-style';
import { money } from '../shared';

type TopProduct = PurchasesResponse['topProducts'][number];

const NUMERIC: ReadonlyArray<[label: string, key: keyof TopProduct, isMoney?: boolean]> = [
  ['Unidades', 'quantity'],
  ['Recibos', 'receipts'],
  ['En oferta', 'matchedReceipts'],
  ['Vendido', 'revenue', true],
];

/** Productos más comprados según los recibos. Sin recibos no se muestra. */
export default function TopProductsTable({ products }: { products: TopProduct[] }) {
  if (!products.length) return null;
  return (
    <PanelCard>
      <SectionHeader
        title="Productos más comprados"
        hint="Según los recibos"
      />
      <Box sx={{ overflowX: 'auto' }}>
        <Table sx={{ ...designTable, minWidth: 560 }}>
          <TableHead>
            <TableRow>
              <TableCell scope="col">Producto</TableCell>
              {NUMERIC.map(([label]) => (
                <TableCell
                  key={label}
                  scope="col"
                  sx={numCell}
                >
                  {label}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {products.map((p) => (
              <TableRow
                key={p.name}
                hover
              >
                <TableCell
                  component="th"
                  scope="row"
                  sx={{
                    maxWidth: 280,
                    fontWeight: 600,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {p.name}
                </TableCell>
                {NUMERIC.map(([label, key, isMoney]) => (
                  <TableCell
                    key={label}
                    sx={numCell}
                  >
                    {isMoney ? money(p[key] as number) : p[key]}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Box>
    </PanelCard>
  );
}
