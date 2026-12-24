'use client';

import QboStoreBillingCard from '@/components/qbo/QboStoreBillingCard';
import AddIcon from '@mui/icons-material/Add';
import PaymentsIcon from '@mui/icons-material/Payments';
import RefreshIcon from '@mui/icons-material/Refresh';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  IconButton,
  LinearProgress,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import { useState, type ReactNode } from 'react';
import { BillingSummaryCards } from './BillingSummaryCards';
import { BILLING_CURRENCY } from './constants';
import { GeneralPaymentsTable } from './GeneralPaymentsTable';
import { InvoicePaymentsDialog } from './InvoicePaymentsDialog';
import { InvoicesTable } from './InvoicesTable';
import { NewInvoiceDialog } from './NewInvoiceDialog';
import { RegisterPaymentDialog } from './RegisterPaymentDialog';
import { StorePricingCard, type StorePricing } from './StorePricingCard';
import { useStoreBilling, type BillingInvoice } from './use-store-billing';
import { formatMoney } from './utils/billingFormatters';

type Props = {
  storeId: string;
  storeName?: string;
  /** Tarifas negociadas de la tienda, si tiene. */
  pricing?: StorePricing | null;
};

/** Qué diálogo está abierto. Cada diálogo se monta al abrir: arranca limpio siempre. */
type OpenDialog =
  | { kind: 'none' }
  | { kind: 'new-invoice' }
  | { kind: 'payment'; invoice?: BillingInvoice }
  | { kind: 'invoice-payments'; invoice: BillingInvoice };

const SectionCard = ({ title, children }: { title: string; children: ReactNode }) => (
  <Card>
    <CardHeader
      sx={{ px: 3, py: 2 }}
      title={
        <Typography
          variant="subtitle1"
          fontWeight={600}
        >
          {title}
        </Typography>
      }
    />
    <CardContent sx={{ p: 0 }}>{children}</CardContent>
  </Card>
);

export function StoreBillingPanel({ storeId, storeName, pricing }: Props) {
  const billing = useStoreBilling(storeId);
  const [dialog, setDialog] = useState<OpenDialog>({ kind: 'none' });
  const close = () => setDialog({ kind: 'none' });

  const retry = (
    <Button
      color="inherit"
      onClick={billing.refresh}
    >
      Reintentar
    </Button>
  );

  return (
    <Stack
      spacing={3}
      p={3}
    >
      {/* Cartera real según QuickBooks. Va arriba porque incluye los cargos que el
          contador emite a mano y el pipeline nunca vio — es el saldo que se cobra. */}
      <QboStoreBillingCard storeId={storeId} />

      {/* Antes que las facturas: si la tarifa está mal, todo lo de abajo sale mal. */}
      <StorePricingCard
        storeId={storeId}
        pricing={pricing}
      />

      <Card sx={{ overflow: 'hidden' }}>
        <CardHeader
          sx={{ pb: 1.5, px: 3, pt: 2.5 }}
          title={
            <Stack
              direction="row"
              alignItems="center"
              justifyContent="space-between"
              flexWrap="wrap"
              gap={2}
            >
              <Box>
                <Typography
                  variant="subtitle1"
                  fontWeight={700}
                >
                  Facturación y morosidad
                </Typography>
                <Typography
                  variant="caption"
                  color="text.secondary"
                >
                  {storeName || 'Facturas y pagos registrados en Sweepstouch'}
                </Typography>
              </Box>

              <Stack
                direction="row"
                gap={1.5}
                alignItems="center"
              >
                <Tooltip title="También se crea en QuickBooks">
                  <Button
                    variant="outlined"
                    size="small"
                    startIcon={<AddIcon />}
                    onClick={() => setDialog({ kind: 'new-invoice' })}
                  >
                    Nueva factura
                  </Button>
                </Tooltip>

                <Button
                  variant="contained"
                  size="small"
                  startIcon={<PaymentsIcon />}
                  onClick={() => setDialog({ kind: 'payment' })}
                >
                  Registrar pago
                </Button>

                <Tooltip title="Refrescar">
                  <span>
                    <IconButton
                      aria-label="Refrescar facturación"
                      onClick={billing.refresh}
                      disabled={billing.refreshing}
                    >
                      <RefreshIcon fontSize="small" />
                    </IconButton>
                  </span>
                </Tooltip>
              </Stack>
            </Stack>
          }
        />

        <CardContent sx={{ pt: 0, pb: 3, px: 3 }}>
          {(billing.summaryLoading || billing.refreshing) && (
            <Box mb={2}>
              <LinearProgress />
            </Box>
          )}

          {/* Sin esto un fallo mostraba $0 facturado / $0 pendiente como si fuera verdad. */}
          {billing.summaryError ? (
            <Alert
              severity="error"
              action={retry}
            >
              No se pudo cargar el saldo de la tienda.
            </Alert>
          ) : (
            billing.summary && (
              <Stack gap={1.5}>
                <BillingSummaryCards
                  totalInvoiced={billing.summary.totalInvoiced}
                  totalPaid={billing.summary.totalPaid}
                  totalPending={billing.summary.totalPending}
                  currency={BILLING_CURRENCY}
                  maxDaysOverdue={billing.summary.maxDaysOverdue}
                />
                {billing.summary.creditBalance > 0 && (
                  <Alert severity="info">
                    La tienda tiene{' '}
                    {formatMoney(billing.summary.creditBalance, BILLING_CURRENCY)} a favor: pagó
                    más de lo facturado.
                  </Alert>
                )}
                {billing.summary.generalPaid == null && (
                  <Alert
                    severity="warning"
                    action={retry}
                  >
                    No se pudieron cargar los pagos sin factura: lo pendiente puede ser menor.
                  </Alert>
                )}
              </Stack>
            )
          )}
        </CardContent>
      </Card>

      <SectionCard title="Facturas de la tienda">
        {billing.invoicesLoading ? (
          <Box p={3}>
            <LinearProgress />
          </Box>
        ) : billing.invoicesError ? (
          <Box p={3}>
            <Alert
              severity="error"
              action={retry}
            >
              No se pudieron cargar las facturas.
            </Alert>
          </Box>
        ) : billing.invoices.length === 0 ? (
          <Box p={3}>
            <Typography
              variant="body2"
              color="text.secondary"
            >
              Esta tienda aún no tiene facturas registradas.
            </Typography>
          </Box>
        ) : (
          <InvoicesTable
            invoices={billing.invoices}
            onPay={(invoice) => setDialog({ kind: 'payment', invoice })}
            onViewPayments={(invoice) => setDialog({ kind: 'invoice-payments', invoice })}
          />
        )}
      </SectionCard>

      {billing.generalPayments.length > 0 && (
        <SectionCard title="Pagos sin factura">
          <GeneralPaymentsTable payments={billing.generalPayments} />
        </SectionCard>
      )}

      {dialog.kind === 'new-invoice' && (
        <NewInvoiceDialog
          storeId={storeId}
          onClose={close}
        />
      )}

      {dialog.kind === 'payment' && (
        <RegisterPaymentDialog
          storeId={storeId}
          invoice={dialog.invoice}
          onClose={close}
        />
      )}

      {dialog.kind === 'invoice-payments' && (
        <InvoicePaymentsDialog
          invoice={dialog.invoice}
          onClose={close}
        />
      )}
    </Stack>
  );
}
