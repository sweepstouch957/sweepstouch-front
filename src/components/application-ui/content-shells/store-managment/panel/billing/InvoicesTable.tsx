'use client';

import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import PaymentsIcon from '@mui/icons-material/Payments';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import {
  Chip,
  IconButton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
} from '@mui/material';
import { invoiceStatusMeta } from './constants';
import type { BillingInvoice } from './use-store-billing';
import { formatDate, formatMoney } from './utils/billingFormatters';

type Props = {
  invoices: BillingInvoice[];
  onPay: (invoice: BillingInvoice) => void;
  onViewPayments: (invoice: BillingInvoice) => void;
};

/** Por qué no se puede registrar un pago en esta factura, o `null` si sí se puede. */
const payBlockedReason = (inv: BillingInvoice): string | null => {
  if (inv.status === 'cancelled') return 'Factura cancelada: no admite pagos';
  if (inv.status === 'paid' || inv.pending === 0) return 'Esta factura ya está pagada';
  if (inv.pending == null) return 'No se pudo calcular lo pendiente. Refresca la pantalla.';
  return null;
};

export function InvoicesTable({ invoices, onPay, onViewPayments }: Props) {
  return (
    <TableContainer>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Fecha</TableCell>
            <TableCell>Nº</TableCell>
            <TableCell>Descripción</TableCell>
            <TableCell align="right">Total</TableCell>
            <TableCell align="right">Pagado</TableCell>
            <TableCell align="right">Pendiente</TableCell>
            <TableCell align="center">Estado</TableCell>
            <TableCell align="center">Acciones</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {invoices.map((inv) => {
            const status = invoiceStatusMeta(inv.status);
            const blocked = payBlockedReason(inv);
            const hasPayments = (inv.paid ?? 0) > 0 || inv.status !== 'open';

            return (
              <TableRow key={inv._id}
hover>
                <TableCell>{formatDate(inv.createdAt)}</TableCell>
                <TableCell>{inv.invoiceNumber ?? '—'}</TableCell>
                <TableCell>{inv.items?.[0]?.description || '—'}</TableCell>
                <TableCell align="right">{formatMoney(inv.total, inv.currency)}</TableCell>
                <TableCell align="right">{formatMoney(inv.paid, inv.currency)}</TableCell>
                <TableCell align="right"
sx={{ fontWeight: inv.pending ? 700 : 400 }}>
                  {formatMoney(inv.pending, inv.currency)}
                </TableCell>
                <TableCell align="center">
                  <Chip size="small"
label={status.label}
color={status.color} />
                </TableCell>
                <TableCell align="center">
                  <Stack direction="row"
justifyContent="center"
spacing={0.5}>
                    <Tooltip title={blocked ?? 'Registrar un pago de esta factura'}>
                      <span>
                        <IconButton
                          size="small"
                          aria-label="Registrar un pago de esta factura"
                          disabled={Boolean(blocked)}
                          onClick={() => onPay(inv)}
                        >
                          <PaymentsIcon fontSize="small" />
                        </IconButton>
                      </span>
                    </Tooltip>

                    {hasPayments && (
                      <Tooltip title="Ver los pagos de esta factura">
                        <IconButton
                          size="small"
                          aria-label="Ver los pagos de esta factura"
                          onClick={() => onViewPayments(inv)}
                        >
                          <ReceiptLongIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}

                    {inv.fileUrl && (
                      <Tooltip title="Abrir el archivo de la factura">
                        <IconButton
                          size="small"
                          aria-label="Abrir el archivo de la factura"
                          component="a"
                          href={inv.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <DescriptionOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                  </Stack>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
