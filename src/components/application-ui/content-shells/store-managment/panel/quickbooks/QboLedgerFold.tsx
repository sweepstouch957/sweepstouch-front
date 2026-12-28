'use client';

import { InvoiceDialog } from '@/components/application-ui/content-shells/qbo-receivables/invoice-dialog';
import { money } from '@/components/application-ui/content-shells/qbo-receivables/constants';
import type { QboInvoiceRow, QboPaymentRow } from '@/services/qbo.service';
import { Box, Button, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import { useState } from 'react';
import { PanelCard, StatusPill } from '../../panel-kit';
import { Fold, rowActionSx, tableSx } from '../billing/billing-ui';
import { overdueLabel } from '../billing/debt-age';
import { formatDate } from '../billing/utils/billingFormatters';

type Props = {
  invoices: QboInvoiceRow[];
  payments: QboPaymentRow[];
};

/**
 * Lo que QuickBooks tiene de esta tienda, plegado: las facturas que todavía se deben
 * (con su detalle y PDF, que cobranza necesita para reclamar) y los últimos pagos.
 */
export function QboLedgerFold({ invoices, payments }: Props) {
  const [invoiceId, setInvoiceId] = useState<string | null>(null);
  const open = invoices.filter((i) => i.balance > 0);
  const lastPayments = payments.slice(0, 5);

  if (!open.length && !lastPayments.length) return null;

  return (
    <PanelCard>
      <Fold
        title={`Facturas abiertas en QuickBooks (${open.length})`}
        hint="Las facturas que todavía se deben y los últimos pagos, tal como están en QuickBooks."
      >
        {open.length > 0 && (
          <Box sx={{ overflowX: 'auto' }}>
            <Table sx={{ minWidth: 680, ...tableSx }}>
              <TableHead>
                <TableRow>
                  <TableCell>Factura</TableCell>
                  <TableCell>Fecha</TableCell>
                  <TableCell>Vence</TableCell>
                  <TableCell className="num">Total</TableCell>
                  <TableCell className="num">Pendiente</TableCell>
                  <TableCell>Estado</TableCell>
                  <TableCell>Acciones</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {open.map((i) => {
                  const overdue = overdueLabel(i.daysOverdue);
                  return (
                    <TableRow key={i.qboId}>
                      <TableCell
                        component="th"
                        scope="row"
                      >
                        #{i.docNumber || i.qboId}
                      </TableCell>
                      <TableCell className="soft">{formatDate(i.txnDate)}</TableCell>
                      <TableCell className="soft">{formatDate(i.dueDate)}</TableCell>
                      <TableCell className="num">{money(i.total)}</TableCell>
                      <TableCell
                        className="num"
                        sx={{ fontWeight: 700 }}
                      >
                        {money(i.balance)}
                      </TableCell>
                      <TableCell>
                        <StatusPill
                          label={overdue.label}
                          tone={overdue.tone}
                          dot={false}
                        />
                      </TableCell>
                      <TableCell>
                        {/* El detalle trae el PDF: cobranza lo necesita para reclamar. */}
                        <Button
                          onClick={() => setInvoiceId(i.qboId)}
                          sx={rowActionSx}
                        >
                          Ver detalle
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Box>
        )}

        {lastPayments.length > 0 && (
          <Stack
            gap={0.75}
            sx={{ px: 2.25, py: 1.75, borderTop: open.length ? '1px solid' : 'none', borderColor: 'divider' }}
          >
            <Typography sx={{ fontSize: 13.5, fontWeight: 700 }}>
              Últimos pagos en QuickBooks
            </Typography>
            {lastPayments.map((p) => (
              <Stack
                key={p.qboId}
                direction="row"
                justifyContent="space-between"
                gap={2}
              >
                <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
                  {formatDate(p.date)}
                </Typography>
                <Typography sx={{ fontSize: 13, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                  {money(p.amount)}
                </Typography>
              </Stack>
            ))}
          </Stack>
        )}
      </Fold>

      <InvoiceDialog
        qboId={invoiceId}
        onClose={() => setInvoiceId(null)}
      />
    </PanelCard>
  );
}
