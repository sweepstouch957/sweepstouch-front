'use client';

import { useInvoicePayments } from '@/hooks/fetching/billing/useInvoicePayments';
import CloseIcon from '@mui/icons-material/Close';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  Link,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { invoiceStatusMeta, paymentMethodLabel } from './constants';
import type { BillingInvoice } from './use-store-billing';
import { formatDate, formatMoney } from './utils/billingFormatters';

type Props = {
  invoice: BillingInvoice;
  onClose: () => void;
};

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <Stack spacing={0.5}>
      <Typography variant="body2"
color="text.secondary">
        {label}
      </Typography>
      <Typography variant="subtitle1"
fontWeight={700}>
        {value}
      </Typography>
    </Stack>
  );
}

/** Pagos aplicados a una factura, con el comprobante de cada uno. Se monta sólo abierto. */
export function InvoicePaymentsDialog({ invoice, onClose }: Props) {
  const { payments, totalPaid, isLoading, isError, isSuccess, refetch } = useInvoicePayments(
    invoice._id
  );
  // Comprobante a la vista: el que eligió la persona o, si no eligió, el primero que tenga.
  const [previewId, setPreviewId] = useState<string | null>(null);

  const withFile = payments.filter((p) => Boolean(p.fileUrl));
  const preview = withFile.find((p) => p._id === previewId) ?? withFile[0];
  const previewUrl = preview?.fileUrl ?? null;
  const isPdf = previewUrl?.toLowerCase().includes('.pdf') ?? false;

  const status = invoiceStatusMeta(invoice.status);
  const number = invoice.invoiceNumber || invoice._id.slice(-6);
  // Mismos números que la tabla; si el saldo no cargó, al menos la suma de estos pagos.
  const paid = invoice.paid ?? (isSuccess ? totalPaid : null);

  return (
    <Dialog open
onClose={onClose}
maxWidth="lg"
fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', pr: 2 }}>
        <Stack direction="row"
alignItems="center"
spacing={1}>
          <ReceiptLongIcon fontSize="small" />
          <Typography variant="subtitle1"
fontWeight={700}>
            Pagos de la factura {number}
          </Typography>
        </Stack>
        <IconButton onClick={onClose}
sx={{ ml: 'auto' }}
size="small"
aria-label="Cerrar">
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers>
        <Stack spacing={3}>
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={2}
            justifyContent="space-between"
            alignItems={{ xs: 'flex-start', md: 'center' }}
          >
            <Box>
              <Typography sx={{ fontSize: 15, fontWeight: 700 }}>Factura {number}</Typography>
              <Typography variant="body2"
color="text.secondary">
                {formatDate(invoice.createdAt)}
              </Typography>
              {invoice.items?.[0]?.description && (
                <Typography variant="body2"
sx={{ mt: 0.5 }}>
                  {invoice.items[0].description}
                </Typography>
              )}
            </Box>

            <Stack direction="row"
spacing={3}
alignItems="center">
              <Figure label="Total"
value={formatMoney(invoice.total, invoice.currency)} />
              <Figure label="Pagado"
value={formatMoney(paid, invoice.currency)} />
              <Figure label="Pendiente"
value={formatMoney(invoice.pending, invoice.currency)} />
              <Chip size="small"
label={status.label}
color={status.color} />
            </Stack>
          </Stack>

          <Divider />

          <Stack direction={{ xs: 'column', md: 'row' }}
spacing={3}>
            {/* Comprobante */}
            <Box
              sx={{
                flex: 1,
                minHeight: 260,
                borderRadius: 2,
                border: 1,
                borderColor: 'divider',
                overflow: 'hidden',
                bgcolor: 'background.default',
              }}
            >
              <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                sx={{ px: 2, py: 1, borderBottom: 1, borderColor: 'divider' }}
              >
                <Typography variant="subtitle2">Comprobante de pago</Typography>
                {previewUrl && (
                  <Link href={previewUrl}
target="_blank"
rel="noopener noreferrer"
variant="body2">
                    Abrir en pestaña nueva
                  </Link>
                )}
              </Stack>

              {!previewUrl ? (
                <Stack alignItems="center"
justifyContent="center"
sx={{ p: 2, minHeight: 200 }}>
                  <Typography variant="body2"
color="text.secondary">
                    {payments.length === 0
                      ? 'Esta factura aún no tiene pagos registrados.'
                      : 'Los pagos registrados no tienen comprobante adjunto.'}
                  </Typography>
                </Stack>
              ) : isPdf ? (
                <iframe
                  src={previewUrl}
                  title="Comprobante de pago"
                  style={{ width: '100%', height: 300, border: 'none' }}
                />
              ) : (
                <Stack
                  alignItems="center"
                  justifyContent="center"
                  sx={{ height: 300, bgcolor: 'background.paper' }}
                >
                  <img
                    src={previewUrl}
                    alt="Comprobante de pago"
                    style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                  />
                </Stack>
              )}

              {preview && (
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ px: 2, py: 1, borderTop: 1, borderColor: 'divider' }}
                >
                  Comprobante del pago del {formatDate(preview.createdAt)} ·{' '}
                  {formatMoney(preview.amount, preview.currency)} ·{' '}
                  {paymentMethodLabel(preview.method)}
                </Typography>
              )}
            </Box>

            {/* Pagos */}
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                sx={{ mb: 1 }}
              >
                <Typography variant="subtitle2">Pagos aplicados</Typography>
                {isLoading && <CircularProgress size={20} />}
              </Stack>

              {isError ? (
                <Alert
                  severity="error"
                  action={
                    <Button color="inherit"
size="small"
onClick={() => void refetch()}>
                      Reintentar
                    </Button>
                  }
                >
                  No se pudieron cargar los pagos de esta factura.
                </Alert>
              ) : isLoading ? null : payments.length === 0 ? (
                <Typography variant="body2"
color="text.secondary">
                  Esta factura aún no tiene pagos registrados.
                </Typography>
              ) : (
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Fecha</TableCell>
                      <TableCell>Método</TableCell>
                      <TableCell>Referencia</TableCell>
                      <TableCell align="right">Monto</TableCell>
                      <TableCell align="center">Comprobante</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {payments.map((p) => (
                      <TableRow key={p._id}
hover
selected={p._id === preview?._id}>
                        <TableCell>{formatDate(p.createdAt)}</TableCell>
                        <TableCell>{paymentMethodLabel(p.method)}</TableCell>
                        <TableCell>{p.reference || '—'}</TableCell>
                        <TableCell align="right">{formatMoney(p.amount, p.currency)}</TableCell>
                        <TableCell align="center">
                          {p.fileUrl ? (
                            <Button size="small"
onClick={() => setPreviewId(p._id)}>
                              Ver
                            </Button>
                          ) : (
                            '—'
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                    <TableRow>
                      <TableCell colSpan={3}
sx={{ fontWeight: 700 }}>
                        Suma de estos pagos
                      </TableCell>
                      <TableCell align="right"
sx={{ fontWeight: 700 }}>
                        {formatMoney(totalPaid, invoice.currency)}
                      </TableCell>
                      <TableCell />
                    </TableRow>
                  </TableBody>
                </Table>
              )}
            </Box>
          </Stack>
        </Stack>
      </DialogContent>
    </Dialog>
  );
}
