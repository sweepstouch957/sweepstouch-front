'use client';

import {
  PageHeader,
  Segmented,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { useCustomization } from '@/hooks/use-customization';
import { Container, Stack } from '@mui/material';
import { useState } from 'react';
import CampaignsTab from './campaigns-tab';
import CustomersTab from './customers-tab';
import LiveTab from './live-tab';
import MonitorFilters from './monitor-filters';
import MonitorStats from './monitor-stats';
import ProductsTab from './products-tab';
import StoreTab from './store-tab';
import SummaryTab from './summary-tab';
import { useOverview } from './use-analytics';
import { useMonitorFilters } from './use-monitor-filters';

const TABS = [
  { value: 'summary', label: 'Resumen' },
  { value: 'campaigns', label: 'Campañas' },
  { value: 'products', label: 'Productos' },
  { value: 'customers', label: 'Clientes' },
  { value: 'store', label: 'Tienda' },
  { value: 'live', label: 'En vivo' },
] as const;

type Tab = (typeof TABS)[number]['value'];

/**
 * Monitoreo RCS: pantalla de consulta. Arriba, los números del período; después la
 * tienda y las fechas, que valen para todo; y abajo una vista por pestaña. Cada
 * pestaña pide sólo sus datos, así entrar no dispara todas las consultas a la vez.
 */
export default function RcsMonitor() {
  const customization = useCustomization();
  const [tab, setTab] = useState<Tab>('summary');
  const filters = useMonitorFilters();
  const overview = useOverview(filters.filters);

  return (
    <Container
      maxWidth={customization.stretch ? false : 'xl'}
      sx={{ pt: { xs: 1, sm: 1.5 }, pb: { xs: 2, sm: 3 } }}
    >
      <Stack gap={2}>
        <PageHeader
          eyebrow="Campañas"
          title="Monitoreo RCS"
          description="Mira cómo responden los clientes a las campañas: cuántos mensajes salieron, quién fue a la tienda y qué compró."
        />

        <MonitorStats
          overview={overview.data}
          failed={overview.isError}
        />
        <MonitorFilters filters={filters} />
        <Segmented
          value={tab}
          onChange={setTab}
          options={TABS}
          ariaLabel="Vistas del monitoreo"
        />

        {tab === 'summary' && (
          <SummaryTab
            store={filters.store}
            filters={filters.filters}
            dates={filters.dates}
            overview={overview.data}
            groupBy={filters.groupBy}
            onGroupByChange={filters.setGroupBy}
          />
        )}
        {tab === 'campaigns' && <CampaignsTab filters={filters.filters} />}
        {tab === 'products' && (
          <ProductsTab
            store={filters.store}
            filters={filters.filters}
            dates={filters.dates}
          />
        )}
        {tab === 'customers' && (
          <CustomersTab
            store={filters.store}
            filters={filters.filters}
            dates={filters.dates}
          />
        )}
        {tab === 'store' && (
          <StoreTab
            store={filters.store}
            dates={filters.dates}
          />
        )}
        {tab === 'live' && <LiveTab />}
      </Stack>
    </Container>
  );
}
