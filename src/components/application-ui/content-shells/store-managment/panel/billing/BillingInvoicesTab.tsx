'use client';

import { Alert, Box, Button, Skeleton, Stack, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { EmptyBlock, PanelCard, StatRow, StatTile } from '../../panel-kit';
import { alertSx, CardHead, noteSx } from './billing-ui';
import { BILLING_CURRENCY } from './constants';
import { InvoicesTable } from './InvoicesTable';
import { LocalBalanceNotes, RetryButton } from './LocalBalanceNotes';
import { PaymentsTable } from './PaymentsTable';
import type { BillingInvoice, StoreBilling } from './use-store-billing';
import { formatMoney } from './utils/billingFormatters';

type Props = {
  billing: StoreBilling;
  onPay: (invoice: BillingInvoice) => void;
  onViewPayments: (invoice: BillingInvoice) => void;
};

/** Lo facturado, lo pagado y lo pendiente según lo registrado en Sweepstouch. */
function LocalTotals({ billing }: { billing: StoreBilling }) {
  const { summary } = billing;

  // Sin esto un fallo mostraba $0 facturado / $0 pendiente como si fuera verdad.
  if (billing.summaryError)
    return (
      <Alert
        severity="error"
        sx={alertSx}
        action={<RetryButton onClick={billing.refresh} />}
      >
        No se pudo cargar el saldo de la tienda.
      </Alert>
    );
  if (billing.summaryLoading)
    return (
      <Skeleton
        variant="rounded"
        height={84}
        sx={{ borderRadius: '16px' }}
      />
    );
  if (!summary) return null;

  const days = summary.maxDaysOverdue;
  const late = days > 0 && summary.totalPending > 0;
  // La morosidad en palabras: cuánto lleva sin pagarse la factura pendiente más vieja.
  const overdueText =
    summary.totalPending <= 0
      ? 'Sin saldo pendiente'
      : late
        ? `${days} ${days === 1 ? 'día' : 'días'} de atraso`
        : 'Pendiente, sin atraso';

  return (
    <Stack gap={1.25}>
      <Typography sx={noteSx}>
        Esto es lo registrado en Sweepstouch. Si no coincide con «Debe hoy», la cifra oficial es
        la de QuickBooks.
      </Typography>
      <StatRow>
        <StatTile
          label="Facturado"
          value={formatMoney(summary.totalInvoiced, BILLING_CURRENCY)}
          hint="Facturas no canceladas"
        />
        <StatTile
          label="Pagado"
          value={formatMoney(summary.totalPaid, BILLING_CURRENCY)}
          hint="Pagos con y sin factura"
        />
        <StatTile
          label="Pendiente"
          value={formatMoney(summary.totalPending, BILLING_CURRENCY)}
          hint={overdueText}
          tone={late ? 'error' : 'neutral'}
        />
      </StatRow>
      <LocalBalanceNotes
        summary={summary}
        onRetry={billing.refresh}
      />
    </Stack>
  );
}

function CardBody({
  loading,
  error,
  empty,
  onRetry,
  children,
}: {
  loading: boolean;
  /** Qué no se pudo cargar, o '' si cargó. */
  error: string;
  /** Título y ayuda del bloque vacío, o `null` si hay filas. */
  empty: { title: string; hint: string } | null;
  onRetry: () => void;
  children: ReactNode;
}) {
  if (loading)
    return (
      <Box sx={{ p: 2.25 }}>
        <Skeleton
          variant="rounded"
          height={96}
        />
      </Box>
    );
  if (error)
    return (
      <Box sx={{ p: 2.25 }}>
        <Alert
          severity="error"
          sx={alertSx}
          action={<RetryButton onClick={onRetry} />}
        >
          {error}
        </Alert>
      </Box>
    );
  if (empty)
    return (
      <EmptyBlock
        title={empty.title}
        hint={empty.hint}
      />
    );
  return children;
}

/** Pestaña «Facturas y pagos»: las dos tablas, tal cual están registradas aquí. */
export function BillingInvoicesTab({ billing, onPay, onViewPayments }: Props) {
  return (
    <Stack gap={2}>
      <LocalTotals billing={billing} />

      <PanelCard>
        <CardHead
          title="Facturas"
          hint="Pendiente = total menos lo que ya se pagó."
        />
        <CardBody
          loading={billing.invoicesLoading}
          error={billing.invoicesError ? 'No se pudieron cargar las facturas.' : ''}
          empty={
            billing.invoices.length === 0
              ? {
                  title: 'Sin facturas',
                  hint: 'Esta tienda aún no tiene facturas registradas.',
                }
              : null
          }
          onRetry={billing.refresh}
        >
          <InvoicesTable
            invoices={billing.invoices}
            onPay={onPay}
            onViewPayments={onViewPayments}
          />
        </CardBody>
      </PanelCard>

      <PanelCard>
        <CardHead
          title="Pagos recibidos"
          hint="Todo pago aparece aquí, aunque no esté atado a una factura."
        />
        <CardBody
          loading={billing.paymentsLoading}
          error={billing.paymentsError ? 'No se pudieron cargar los pagos.' : ''}
          empty={
            billing.payments.length === 0
              ? { title: 'Sin pagos', hint: 'Cuando se registre un pago va a aparecer aquí.' }
              : null
          }
          onRetry={billing.refresh}
        >
          <PaymentsTable
            payments={billing.payments}
            invoices={billing.invoices}
          />
          {billing.generalPayments.length > 0 && (
            <Typography
              sx={{ px: 2.25, py: 1.5, borderTop: '1px solid', borderColor: 'divider', ...noteSx }}
            >
              Los pagos sin factura de origen «Manual» ya están restados del pendiente. Los de
              origen «QuickBooks» no se restan aquí: su saldo real es el de QuickBooks.
            </Typography>
          )}
        </CardBody>
      </PanelCard>

      <Alert
        severity="warning"
        icon={false}
        sx={alertSx}
      >
        «Nueva factura» también la crea en QuickBooks. Antes de guardar se avisa, y el botón se
        bloquea al primer clic para no duplicarla.
      </Alert>
    </Stack>
  );
}
