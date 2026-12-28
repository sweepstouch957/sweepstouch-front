import { CircularProgress, Stack, TablePagination, Typography } from '@mui/material';
import type { Dispatch, SetStateAction } from 'react';
import ActivityTable from './activity-table';
import CampaignReport from './campaign-report';
import InvoicesTable from './invoices-table';
import { SalesHero } from './sales-header';
import SalesMetrics from './sales-metrics';
import SalesTable from './sales-table';
import type { useOnboarding } from './use-onboarding';

export type SalesUi = {
  page: number;
  query: string;
  area: string;
  filter: string;
  view: string;
  tab: string;
  from: string;
  to: string;
};
export default function SalesList({
  ui,
  h,
  setUi,
  open,
}: {
  ui: SalesUi;
  h: ReturnType<typeof useOnboarding>;
  setUi: Dispatch<SetStateAction<SalesUi>>;
  open: (id: string, tab?: string) => Promise<void>;
}) {
  const listLoading =
    ui.view === 'Facturas'
      ? false
      : ui.view === 'Historial'
        ? h.activityLoading
        : ui.view === 'Reporte de campañas'
          ? h.reportLoading
          : h.loading;
  return (
    <>
      <SalesHero
        view={ui.view}
        onCreate={() => {
          setUi({ ...ui, view: 'Cotizaciones', tab: 'Propuesta', page: 0 });
          void h.create();
        }}
        disabled={h.busy}
      />
      {ui.view === 'Cotizaciones' && (
        <SalesMetrics
          deals={h.records}
          summary={h.summary?.states}
          filter={ui.filter}
          onFilter={(filter) => setUi({ ...ui, filter, page: 0 })}
        />
      )}
      {listLoading ? (
        <Stack
          alignItems="center"
          sx={{ py: 5 }}
        >
          <CircularProgress />
          <Typography
            variant="body2"
            sx={{ mt: 1 }}
          >
            Cargando información…
          </Typography>
        </Stack>
      ) : ui.view === 'Facturas' ? (
        <InvoicesTable
          query={ui.query}
          from={ui.from}
          to={ui.to}
          page={ui.page}
          onQuery={(query) => setUi({ ...ui, query, page: 0 })}
          onDates={(from, to) => setUi({ ...ui, from, to, page: 0 })}
          onPage={(page) => setUi({ ...ui, page })}
          onOpen={(id) => void open(id, 'Factura')}
        />
      ) : ui.view === 'Reporte de campañas' ? (
        <CampaignReport
          deals={h.reports}
          onSelect={(deal) => void open(deal.id, deal.step >= 6 ? 'Campaña' : 'Audiencia')}
        />
      ) : ui.view === 'Historial' ? (
        <ActivityTable
          rows={h.activity?.data || []}
          query={ui.query}
          onQuery={(query) => setUi({ ...ui, query, page: 0 })}
          onSelect={(id) => void open(id, 'Historial')}
        />
      ) : (
        <SalesTable
          deals={h.records}
          allDeals={h.records}
          areaCounts={h.summary?.areas}
          view={ui.view}
          area={ui.area}
          query={ui.query}
          filter={ui.filter}
          from={ui.from}
          to={ui.to}
          totalCount={h.total}
          onDates={(from, to) => setUi({ ...ui, from, to, page: 0 })}
          onArea={(area) => setUi({ ...ui, area, page: 0 })}
          onQuery={(query) => setUi({ ...ui, query, page: 0 })}
          onFilter={(filter) => setUi({ ...ui, filter, page: 0 })}
          onSelect={(deal) => void open(deal.id)}
        />
      )}
      {!['Reporte de campañas', 'Facturas'].includes(ui.view) && (
        <TablePagination
          component="div"
          count={ui.view === 'Historial' ? h.activity?.total || 0 : h.total}
          page={ui.page}
          rowsPerPage={25}
          rowsPerPageOptions={[25]}
          onPageChange={(_, page) => setUi({ ...ui, page })}
          labelRowsPerPage="Filas"
        />
      )}
    </>
  );
}
