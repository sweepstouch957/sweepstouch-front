import { onboardingService, type InvoiceRow } from '@/services/onboarding.service';
import {
  Alert,
  Box,
  Button,
  Chip,
  LinearProgress,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { EmptyBlock, PanelCard, StatusPill } from '../store-managment/panel-kit';
import DateRangeFilter from './date-range-filter';
import { documentDate } from './document-date';
import { money } from './model';

export default function InvoicesTable({
  query,
  from,
  to,
  page,
  onQuery,
  onDates,
  onPage,
  onOpen,
}: {
  query: string;
  from: string;
  to: string;
  page: number;
  onQuery: (value: string) => void;
  onDates: (from: string, to: string) => void;
  onPage: (page: number) => void;
  onOpen: (id: string) => void;
}) {
  const [downloading, setDownloading] = useState('');
  const [error, setError] = useState('');
  const invalid = Boolean(from && to && from > to);
  const invoices = useQuery({
    queryKey: ['onboarding', 'invoices', { query, from, to, page }],
    queryFn: () =>
      onboardingService.invoices({
        q: query,
        from: from || undefined,
        to: to || undefined,
        page: page + 1,
        limit: 25,
      }),
    enabled: !invalid,
  });
  async function download(row: InvoiceRow) {
    setDownloading(row.id);
    setError('');
    try {
      const blob = await onboardingService.file(row.caseId, row.id);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = row.fileName;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setError('No se pudo descargar el borrador. Vuelve a intentarlo.');
    } finally {
      setDownloading('');
    }
  }
  const rows = invalid ? [] : invoices.data?.data || [];
  return (
    <PanelCard>
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        gap={1.5}
        alignItems={{ xs: 'stretch', md: 'center' }}
        sx={{ px: 2.6, py: 2.2 }}
      >
        <Stack
          direction="row"
          gap={1}
          alignItems="center"
          sx={{ mr: 'auto' }}
        >
          <Typography
            component="h2"
            variant="h4"
          >
            Facturas
          </Typography>
          <Chip
            size="small"
            label={invalid ? 0 : invoices.data?.total || 0}
          />
        </Stack>
        <TextField
          size="small"
          placeholder="Buscar código, tienda o cotización"
          value={query}
          onChange={(event) => onQuery(event.target.value)}
          inputProps={{
            'aria-label': 'Buscar factura por código, tienda o cotización',
            maxLength: 100,
          }}
          sx={{ width: { xs: '100%', md: 320 } }}
        />
      </Stack>
      <Box sx={{ px: 2.6, pb: 2 }}>
        <DateRangeFilter
          from={from}
          to={to}
          onChange={onDates}
        />
        <Typography
          variant="caption"
          color="text.secondary"
        >
          El rango usa la fecha del borrador. Todos los documentos son borradores, sin emitir en
          QuickBooks.
        </Typography>
      </Box>
      {error && (
        <Alert
          severity="error"
          onClose={() => setError('')}
        >
          {error}
        </Alert>
      )}
      {invoices.isError && !invalid && (
        <Alert
          severity="error"
          action={
            <Button
              color="inherit"
              onClick={() => void invoices.refetch()}
            >
              Reintentar
            </Button>
          }
        >
          No se pudieron cargar las facturas.
        </Alert>
      )}
      {invoices.isFetching && !invalid && <LinearProgress />}
      <TableContainer>
        <Table
          aria-label="Facturas generadas"
          sx={{ minWidth: 850 }}
        >
          <TableHead>
            <TableRow>
              {[
                'Tienda',
                'Código',
                'Cotización',
                'Fecha factura',
                'Versión',
                'Estado',
                'Total',
                'Acciones',
              ].map((label) => (
                <TableCell
                  key={label}
                  align={label === 'Total' ? 'right' : 'left'}
                >
                  {label}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row) => (
              <TableRow
                key={`${row.caseId}-${row.id}`}
                hover
              >
                <TableCell>
                  <Button
                    color="inherit"
                    onClick={() => onOpen(row.caseId)}
                  >
                    {row.storeName || 'Sin nombre'}
                  </Button>
                </TableCell>
                <TableCell>{row.code}</TableCell>
                <TableCell>{row.quote}</TableCell>
                <TableCell sx={{ whiteSpace: 'nowrap' }}>{documentDate(row.date, 'es')}</TableCell>
                <TableCell>v{row.revision}</TableCell>
                <TableCell>
                  <StatusPill
                    label="Borrador"
                    tone="warning"
                  />
                </TableCell>
                <TableCell align="right">{money(row.total)}</TableCell>
                <TableCell>
                  <Button
                    size="small"
                    disabled={Boolean(downloading)}
                    onClick={() => void download(row)}
                  >
                    {downloading === row.id ? 'Descargando…' : 'Descargar PDF'}
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      {!rows.length && !invoices.isFetching && !invoices.isError && !invalid && (
        <EmptyBlock
          title="Sin facturas"
          hint="Genera un borrador desde la pestaña Factura de un expediente o cambia los filtros."
        />
      )}
      <TablePagination
        component="div"
        count={invalid ? 0 : invoices.data?.total || 0}
        page={page}
        rowsPerPage={25}
        rowsPerPageOptions={[25]}
        onPageChange={(_, value) => onPage(value)}
        labelRowsPerPage="Filas"
      />
    </PanelCard>
  );
}
