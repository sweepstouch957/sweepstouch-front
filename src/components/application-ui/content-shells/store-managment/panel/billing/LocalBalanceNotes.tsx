'use client';

import { Alert, Button } from '@mui/material';
import { alertSx } from './billing-ui';
import { BILLING_CURRENCY } from './constants';
import type { BillingSummary } from './use-store-billing';
import { formatMoney } from './utils/billingFormatters';

export const RetryButton = ({ onClick }: { onClick: () => void }) => (
  <Button
    color="inherit"
    size="small"
    onClick={onClick}
  >
    Reintentar
  </Button>
);

/** Avisos sobre el saldo registrado aquí: saldo a favor y pagos que no cargaron. */
export function LocalBalanceNotes({
  summary,
  onRetry,
}: {
  summary: BillingSummary;
  onRetry: () => void;
}) {
  return (
    <>
      {summary.creditBalance > 0 && (
        <Alert
          severity="info"
          sx={alertSx}
        >
          La tienda tiene {formatMoney(summary.creditBalance, BILLING_CURRENCY)} a favor: pagó más
          de lo facturado.
        </Alert>
      )}
      {summary.generalPaid == null && (
        <Alert
          severity="warning"
          sx={alertSx}
          action={<RetryButton onClick={onRetry} />}
        >
          No se pudieron cargar los pagos sin factura: lo pendiente puede ser menor.
        </Alert>
      )}
    </>
  );
}

