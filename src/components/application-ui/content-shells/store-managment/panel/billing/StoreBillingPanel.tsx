'use client';

import RefreshIcon from '@mui/icons-material/Refresh';
import { Box, Button, LinearProgress, Stack, Tooltip } from '@mui/material';
import { useState } from 'react';
import { kitButton, Segmented } from '../../panel-kit';
import { SectionActions } from '../../SectionFrame';
import StoreQuickbooksPanel from '../quickbooks/StoreQuickbooksPanel';
import { BillingInvoicesTab } from './BillingInvoicesTab';
import { BillingSummaryTab } from './BillingSummaryTab';
import { InvoicePaymentsDialog } from './InvoicePaymentsDialog';
import { NewInvoiceDialog } from './NewInvoiceDialog';
import { RegisterPaymentDialog } from './RegisterPaymentDialog';
import { StorePricingCard, type StorePricing } from './StorePricingCard';
import { useStoreBilling, type BillingInvoice } from './use-store-billing';

export type BillingTab = 'resumen' | 'facturas' | 'tarifas' | 'qb';

type Props = {
  storeId: string;
  storeName?: string;
  /** Tarifas negociadas de la tienda, si tiene. */
  pricing?: StorePricing | null;
  /** Pestaña con la que abre (el link viejo de QuickBooks llega con `qb`). */
  initialTab?: BillingTab;
};

/** Qué diálogo está abierto. Cada diálogo se monta al abrir: arranca limpio siempre. */
type OpenDialog =
  | { kind: 'none' }
  | { kind: 'new-invoice' }
  | { kind: 'payment'; invoice?: BillingInvoice }
  | { kind: 'invoice-payments'; invoice: BillingInvoice };

export function StoreBillingPanel({ storeId, storeName, pricing, initialTab = 'resumen' }: Props) {
  const billing = useStoreBilling(storeId);
  const [dialog, setDialog] = useState<OpenDialog>({ kind: 'none' });
  const close = () => setDialog({ kind: 'none' });

  const [tab, setTab] = useState<BillingTab>(initialTab);
  // Si el menú pide otra pestaña con el panel ya abierto, se le hace caso.
  const [askedTab, setAskedTab] = useState(initialTab);
  if (askedTab !== initialTab) {
    setAskedTab(initialTab);
    setTab(initialTab);
  }

  const [pricingDirty, setPricingDirty] = useState(false);

  return (
    <Stack gap={2}>
      <SectionActions>
        <Tooltip title="También se crea en QuickBooks">
          <Button
            onClick={() => setDialog({ kind: 'new-invoice' })}
            sx={kitButton.outline}
          >
            Nueva factura
          </Button>
        </Tooltip>
        <Button
          onClick={() => setDialog({ kind: 'payment' })}
          sx={kitButton.primary}
        >
          Registrar pago
        </Button>
      </SectionActions>

      <Stack
        direction="row"
        flexWrap="wrap"
        alignItems="center"
        justifyContent="space-between"
        gap={1.5}
      >
        <Segmented<BillingTab>
          ariaLabel="Partes de la facturación"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'resumen', label: 'Resumen' },
            { value: 'facturas', label: 'Facturas y pagos' },
            { value: 'tarifas', label: pricingDirty ? 'Tarifas · sin guardar' : 'Tarifas' },
            { value: 'qb', label: 'QuickBooks' },
          ]}
        />
        {/* Tarifas no tiene nada que traer y QuickBooks trae su propio «Actualizar ahora». */}
        {(tab === 'resumen' || tab === 'facturas') && (
          <Button
            startIcon={<RefreshIcon fontSize="small" />}
            onClick={billing.refresh}
            disabled={billing.refreshing}
            sx={kitButton.outline}
          >
            Actualizar
          </Button>
        )}
      </Stack>

      {/* Siempre ocupa su lugar: si apareciera al refrescar, todo lo de abajo saltaría. */}
      <Box sx={{ height: 2, mt: -1, mb: -1 }}>
        {billing.refreshing && <LinearProgress sx={{ height: 2, borderRadius: 1 }} />}
      </Box>

      {tab === 'resumen' && (
        <BillingSummaryTab
          storeId={storeId}
          billing={billing}
          onOpenQb={() => setTab('qb')}
        />
      )}

      {tab === 'facturas' && (
        <BillingInvoicesTab
          billing={billing}
          onPay={(invoice) => setDialog({ kind: 'payment', invoice })}
          onViewPayments={(invoice) => setDialog({ kind: 'invoice-payments', invoice })}
        />
      )}

      {/* Nunca se desmonta: al pasar a otra pestaña no se pierde lo escrito sin guardar. */}
      <Box sx={{ display: tab === 'tarifas' ? 'block' : 'none' }}>
        <StorePricingCard
          storeId={storeId}
          pricing={pricing}
          onDirtyChange={setPricingDirty}
        />
      </Box>

      {/* Se monta sólo al abrirla: sus consultas a QuickBooks no salen antes. */}
      {tab === 'qb' && (
        <StoreQuickbooksPanel
          storeId={storeId}
          storeName={storeName}
        />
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
