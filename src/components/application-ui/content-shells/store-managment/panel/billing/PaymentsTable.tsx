'use client';

import type { StorePayment } from '@/services/billing.service';
import { Box, Link, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import { StatusPill } from '../../panel-kit';
import { ShowMoreButton, tableSx, useShowMore } from './billing-ui';
import { BILLING_CURRENCY, invoiceLabel, paymentMethodLabel } from './constants';
import type { BillingInvoice } from './use-store-billing';
import { formatDate, formatMoney } from './utils/billingFormatters';

type Props = {
  payments: StorePayment[];
  /** Para decir a qué factura se aplicó cada pago. */
  invoices: BillingInvoice[];
};

/** Todos los pagos de la tienda: los aplicados a una factura y los que no. */
export function PaymentsTable({ payments, invoices }: Props) {
  const { visible, hidden, showMore } = useShowMore(payments);
  const invoiceById = new Map(invoices.map((inv) => [inv._id, inv]));
  const appliedTo = (payment: StorePayment) => {
    if (!payment.invoice) return 'Sin factura (pago general)';
    const invoice = invoiceById.get(payment.invoice);
    return invoice ? invoiceLabel(invoice) : 'Una factura';
  };

  return (
    <Box sx={{ overflowX: 'auto' }}>
      <Table sx={{ minWidth: 640, ...tableSx }}>
        <TableHead>
          <TableRow>
            <TableCell>Fecha</TableCell>
            <TableCell>Se aplicó a</TableCell>
            <TableCell>Forma de pago</TableCell>
            <TableCell>Origen</TableCell>
            <TableCell className="num">Monto</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {visible.map((p) => (
            <TableRow key={p._id}>
              <TableCell
                component="th"
                scope="row"
                sx={{ whiteSpace: 'nowrap' }}
              >
                {formatDate(p.createdAt)}
              </TableCell>
              <TableCell
                title={appliedTo(p)}
                sx={{ maxWidth: 280, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
              >
                {appliedTo(p)}
              </TableCell>
              <TableCell className="soft">
                {paymentMethodLabel(p.method)}
                {(p.reference || p.fileUrl) && (
                  <Typography
                    component="span"
                    sx={{ display: 'block', fontSize: 12 }}
                  >
                    {p.fileUrl ? (
                      <Link
                        href={p.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {p.reference || 'Ver comprobante'}
                      </Link>
                    ) : (
                      `Ref. ${p.reference}`
                    )}
                  </Typography>
                )}
              </TableCell>
              <TableCell>
                <StatusPill
                  label={p.qboId ? 'QuickBooks' : 'Manual'}
                  tone={p.qboId ? 'success' : 'neutral'}
                  dot={false}
                />
              </TableCell>
              <TableCell
                className="num"
                sx={{ fontWeight: 700 }}
              >
                {formatMoney(p.amount, p.currency || BILLING_CURRENCY)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <ShowMoreButton
        hidden={hidden}
        onClick={showMore}
      />
    </Box>
  );
}
