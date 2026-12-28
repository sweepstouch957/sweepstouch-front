'use client';

import {
  Box,
  Button,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableRow,
  Tooltip,
} from '@mui/material';
import { StatusPill } from '../../panel-kit';
import { rowActionSx, ShowMoreButton, tableSx, useShowMore } from './billing-ui';
import { BILLING_CURRENCY, invoiceLabel, invoiceState } from './constants';
import type { BillingInvoice } from './use-store-billing';
import { formatDate, formatMoney, roundMoney } from './utils/billingFormatters';

type Props = {
  invoices: BillingInvoice[];
  onPay: (invoice: BillingInvoice) => void;
  onViewPayments: (invoice: BillingInvoice) => void;
};

/** Por qué no se puede registrar un pago en esta factura, o `null` si sí se puede. */
const payBlockedReason = (inv: BillingInvoice): string | null => {
  if (inv.status === 'cancelled') return 'Factura cancelada: no admite pagos';
  if (inv.status === 'paid' || inv.pending === 0) return 'Esta factura ya está pagada';
  if (inv.pending == null) return 'No se pudo calcular lo pendiente. Actualiza la pantalla.';
  return null;
};

export function InvoicesTable({ invoices, onPay, onViewPayments }: Props) {
  const totalPending = roundMoney(invoices.reduce((sum, inv) => sum + (inv.pending ?? 0), 0));
  const { visible, hidden, showMore } = useShowMore(invoices);

  return (
    <Box sx={{ overflowX: 'auto' }}>
      <Table sx={{ minWidth: 860, ...tableSx, '& th, & td': { ...tableSx['& th, & td'], px: 1.25 }, '& tr > :first-of-type': { pl: 2.25 } }}>
        <TableHead>
          <TableRow>
            <TableCell>Factura</TableCell>
            <TableCell>Fecha</TableCell>
            <TableCell>Origen</TableCell>
            <TableCell className="num">Total</TableCell>
            <TableCell className="num">Pagado</TableCell>
            <TableCell className="num">Pendiente</TableCell>
            <TableCell>Estado</TableCell>
            <TableCell>Acciones</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {visible.map((inv) => {
            const state = invoiceState(inv);
            const blocked = payBlockedReason(inv);
            const hasPayments = (inv.paid ?? 0) > 0 || inv.status !== 'open';

            return (
              <TableRow key={inv._id}>
                <TableCell
                  component="th"
                  scope="row"
                  title={invoiceLabel(inv)}
                  sx={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                >
                  {invoiceLabel(inv)}
                </TableCell>
                <TableCell
                  className="soft"
                  sx={{ whiteSpace: 'nowrap' }}
                >
                  {formatDate(inv.createdAt)}
                </TableCell>
                <TableCell>
                  <StatusPill
                    label={inv.qboId ? 'QuickBooks' : 'Manual'}
                    tone={inv.qboId ? 'success' : 'neutral'}
                    dot={false}
                  />
                </TableCell>
                <TableCell className="num">{formatMoney(inv.total, inv.currency)}</TableCell>
                <TableCell className="num">{formatMoney(inv.paid, inv.currency)}</TableCell>
                <TableCell
                  className="num"
                  sx={{ fontWeight: inv.pending ? 700 : 400 }}
                >
                  {formatMoney(inv.pending, inv.currency)}
                </TableCell>
                <TableCell>
                  <StatusPill
                    label={state.label}
                    tone={state.tone}
                    dot={false}
                  />
                </TableCell>
                <TableCell>
                  <Stack
                    direction="row"
                    gap={0.25}
                  >
                    <Tooltip title={blocked ?? 'Registrar un pago de esta factura'}>
                      <span>
                        <Button
                          disabled={Boolean(blocked)}
                          onClick={() => onPay(inv)}
                          sx={rowActionSx}
                        >
                          Pagar
                        </Button>
                      </span>
                    </Tooltip>

                    {hasPayments && (
                      <Button
                        color="inherit"
                        onClick={() => onViewPayments(inv)}
                        sx={rowActionSx}
                      >
                        Ver pagos
                      </Button>
                    )}

                    {inv.fileUrl && (
                      <Button
                        color="inherit"
                        component="a"
                        href={inv.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        sx={rowActionSx}
                      >
                        Archivo
                      </Button>
                    )}
                  </Stack>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell
              component="th"
              scope="row"
              colSpan={5}
            >
              Total pendiente
            </TableCell>
            <TableCell className="num">{formatMoney(totalPending, BILLING_CURRENCY)}</TableCell>
            <TableCell colSpan={2} />
          </TableRow>
        </TableFooter>
      </Table>
      <ShowMoreButton
        hidden={hidden}
        onClick={showMore}
      />
    </Box>
  );
}
