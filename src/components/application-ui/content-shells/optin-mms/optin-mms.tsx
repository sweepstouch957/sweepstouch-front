'use client';

import {
  kitButton,
  PageHeader,
  PanelCard,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { OPTIN_PRICE, useOptinMmsReport } from '@/hooks/optin/useOptinMmsReport';
import { Button, Stack, Typography } from '@mui/material';
import { useRouter } from 'next/navigation';
import { emptyMessage, storeOptinHref } from './constants';
import OptinFilters from './optin-filters';
import OptinList from './optin-list';
import OptinPeriod from './optin-period';
import OptinStats from './optin-stats';
import { useOptinView } from './use-optin-view';

/**
 * Pantalla «Mensajes de confirmación» (Opt-in MMS): cuántos clientes se registraron en
 * cada tienda activa, a cuántos les salió el mensaje con imagen y cuánto costó. Es sólo
 * de consulta; el mensaje se configura en la sección Captación de cada tienda.
 */
export default function OptinMms() {
  const router = useRouter();
  const view = useOptinView();
  const report = useOptinMmsReport({
    startDate: view.period.start,
    endDate: view.period.end,
    search: view.search,
    sortField: view.sort.field,
    sortDir: view.sort.dir,
    showOnlyWithData: view.onlyWithData,
  });

  // Nada cargando y aun así sin números: la consulta del período falló (no se reintenta sola).
  const failed = !report.globalLoading && !report.isAllLoaded;

  return (
    <Stack gap={2}>
      <PageHeader
        eyebrow="Campañas"
        title="Mensajes de confirmación"
        description="El mensaje con imagen que cada tienda le envía al cliente cuando se registra: cuántos salieron y cuánto costaron, tienda por tienda."
        actions={
          <Button
            onClick={report.exportCSV}
            disabled={!report.isAllLoaded || report.filteredRows.length === 0}
            sx={kitButton.primary}
          >
            Descargar reporte
          </Button>
        }
      />

      <OptinPeriod
        period={view.period}
        onPresetChange={view.applyPreset}
        onStartChange={view.pickStart}
        onEndChange={view.pickEnd}
      />

      <OptinStats
        stats={report.globalStats}
        ready={report.isAllLoaded}
      />

      <PanelCard aria-label="Tiendas y sus mensajes de confirmación">
        <OptinFilters
          search={view.search}
          onlyWithData={view.onlyWithData}
          sort={view.sort}
          refreshing={report.isBatchFetching && !report.isBatchLoading}
          onSearchChange={view.setSearch}
          onOnlyWithDataChange={view.setOnlyWithData}
          onSortChange={view.setSort}
        />
        <OptinList
          rows={report.filteredRows}
          loading={report.globalLoading}
          failed={failed}
          empty={emptyMessage(view.search, view.onlyWithData)}
          totals={report.isAllLoaded ? report.footer : undefined}
          sort={view.sort}
          onSort={view.toggleSortBy}
          onOpenStore={(storeId) => router.push(storeOptinHref(storeId))}
        />
      </PanelCard>

      <Typography sx={{ fontSize: 12.5, color: 'text.secondary', lineHeight: 1.5 }}>
        Estos mensajes no aparecen en la lista de campañas: salen solos cada vez que un cliente se
        registra en un sorteo y cada uno cuesta ${OPTIN_PRICE}. A los clientes dados de baja no se
        les envía y no se cobra.
      </Typography>
    </Stack>
  );
}
