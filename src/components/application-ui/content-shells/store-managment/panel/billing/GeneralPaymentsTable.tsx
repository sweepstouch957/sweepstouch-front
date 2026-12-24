'use client';

import type { StorePayment } from '@/services/billing.service';
import {
  Chip,
  Link,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';
import { BILLING_CURRENCY, paymentMethodLabel } from './constants';
import { formatDate, formatMoney } from './utils/billingFormatters';

type Props = {
  payments: StorePayment[];
};

/** Pagos que no están aplicados a ninguna factura. Antes no aparecían en ningún lado. */
export function GeneralPaymentsTable({ payments }: Props) {
  return (
    <TableContainer>
      <Table size="small">
        <caption>
          Los pagos de origen «Manual» ya están restados del pendiente de arriba. Los de origen
          «QuickBooks» no se restan aquí: su saldo real es el de la tarjeta de QuickBooks.
        </caption>
        <TableHead>
          <TableRow>
            <TableCell>Fecha</TableCell>
            <TableCell>Forma de pago</TableCell>
            <TableCell>Referencia</TableCell>
            <TableCell>Origen</TableCell>
            <TableCell align="right">Monto</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {payments.map((p) => (
            <TableRow
              key={p._id}
              hover
            >
              <TableCell>{formatDate(p.createdAt)}</TableCell>
              <TableCell>{paymentMethodLabel(p.method)}</TableCell>
              <TableCell>
                {p.fileUrl ? (
                  <Link
                    href={p.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {p.reference || 'Ver comprobante'}
                  </Link>
                ) : (
                  p.reference || '—'
                )}
              </TableCell>
              <TableCell>
                <Chip
                  size="small"
                  label={p.qboId ? 'QuickBooks' : 'Manual'}
                  color={p.qboId ? 'success' : 'default'}
                  variant="outlined"
                />
              </TableCell>
              <TableCell align="right">
                {formatMoney(p.amount, p.currency || BILLING_CURRENCY)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
