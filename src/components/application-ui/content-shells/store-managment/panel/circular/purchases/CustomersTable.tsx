'use client';

import {
  EmptyBlock,
  PanelCard,
  SectionHeader,
  StatusPill,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { PurchasesByCustomer } from '@/services/shopping-lists.service';
import { Box, Stack, Table, TableBody, TableCell, TableHead, TableRow } from '@mui/material';
import { memo } from 'react';
import { designTable, numCell } from '../customers/table-style';
import { fmtDate, money } from '../shared';

const CustomerRow = memo(function CustomerRow({ c }: { c: PurchasesByCustomer }) {
  return (
    <TableRow hover>
      <TableCell
        component="th"
        scope="row"
      >
        <Stack
          direction="row"
          alignItems="center"
          flexWrap="wrap"
          gap={1}
        >
          <Box sx={{ fontWeight: 700 }}>{c.customerName || c.customerPhone || c.customerId}</Box>
          {!c.inDatabase && <StatusPill label="No está registrado" />}
        </Stack>
      </TableCell>
      <TableCell sx={numCell}>{c.receipts}</TableCell>
      <TableCell sx={numCell}>{c.products}</TableCell>
      <TableCell sx={numCell}>{c.points}</TableCell>
      <TableCell sx={numCell}>{money(c.spend)}</TableCell>
      <TableCell sx={{ color: 'text.secondary', whiteSpace: 'nowrap' }}>
        {fmtDate(c.lastReceiptAt)}
      </TableCell>
    </TableRow>
  );
});

/** Qué compró cada cliente, tenga o no puntos, esté o no registrado en la tienda. */
export default function CustomersTable({ customers }: { customers: PurchasesByCustomer[] }) {
  return (
    <PanelCard>
      <SectionHeader
        title="Qué compró cada cliente"
        hint="Sale de los recibos que escanean"
        count={customers.length || undefined}
      />
      {!customers.length ? (
        <EmptyBlock
          title="Todavía no hay recibos escaneados"
          hint="Cuando un cliente escanee su recibo desde su lista, su compra aparece aquí."
        />
      ) : (
        <Box sx={{ overflowX: 'auto' }}>
          <Table sx={{ ...designTable, minWidth: 640 }}>
            <TableHead>
              <TableRow>
                <TableCell scope="col">Cliente</TableCell>
                <TableCell
                  scope="col"
                  sx={numCell}
                >
                  Recibos
                </TableCell>
                <TableCell
                  scope="col"
                  sx={numCell}
                >
                  Productos
                </TableCell>
                <TableCell
                  scope="col"
                  sx={numCell}
                >
                  Puntos
                </TableCell>
                <TableCell
                  scope="col"
                  sx={numCell}
                >
                  Gasto
                </TableCell>
                <TableCell scope="col">Último recibo</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {customers.map((c) => (
                <CustomerRow
                  key={c.customerId}
                  c={c}
                />
              ))}
            </TableBody>
          </Table>
        </Box>
      )}
    </PanelCard>
  );
}
