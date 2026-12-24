'use client';

/** «Ver compras»: lo que compraron los clientes según sus recibos, y los productos más comprados. */
import {
  EmptyBlock,
  PanelCard,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { Stack } from '@mui/material';
import { KpiSkeleton, ListRowsSkeleton } from '../skeletons';
import CustomersTable from './CustomersTable';
import PurchasesKpis from './PurchasesKpis';
import TopProductsTable from './TopProductsTable';
import { usePurchases } from './use-purchases';

export default function PurchasesSection({ storeSlug }: { storeSlug: string }) {
  const purchases = usePurchases(storeSlug);

  if (purchases.isLoading) {
    return (
      <Stack gap={2}>
        <KpiSkeleton count={5} />
        <ListRowsSkeleton rows={6} />
      </Stack>
    );
  }
  const d = purchases.data;
  if (!d) {
    return (
      <PanelCard>
        <EmptyBlock
          title="No se pudieron leer las compras"
          hint="Cierra «Ver compras» y vuelve a abrirlo en un momento."
        />
      </PanelCard>
    );
  }

  return (
    <Stack gap={2}>
      <PurchasesKpis totals={d.totals} />
      <CustomersTable customers={d.customers} />
      <TopProductsTable products={d.topProducts} />
    </Stack>
  );
}
