'use client';

import { useMemo, useState } from 'react';
import { CheckCircle, Download, ErrorOutline, HelpOutline, Refresh, Search, SmsOutlined } from '@mui/icons-material';
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  InputAdornment,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { useMutation } from '@tanstack/react-query';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { phoneValidLabel } from '@/components/application-ui/tables/cashiers/cashier-helpers';
import { useSmsAudit } from '@/hooks/fetching/cashiers/useCashiers';
import type { SmsAuditRow } from '@/services/cashier.service';
import { tint, tintBorder } from '@/theme/semantic';
import { textHas } from '@/utils/text';
import { formatRangeLabel } from '@/utils/ymd-range';
import { exportSmsAuditXlsx } from './sms-audit-export';
import { matchesSmsFilter, SMS_FILTERS, SMS_STATUS, type SmsFilter } from './sms-audit-status';

interface Props {
  storeId: string;
  storeName?: string;
  /** Rango del panel, días locales 'YYYY-MM-DD'. */
  startDate: string;
  endDate: string;
}

const ROWS_PER_PAGE = 25;
const chipSx = { fontWeight: 600, fontSize: 11 } as const;
const headCellSx = { fontWeight: 700 } as const;

function SummaryCard({ label, value, pct, color }: { label: string; value: number; pct?: number; color: string }) {
  return (
    <Paper
      variant="outlined"
      sx={{ flex: '1 1 140px', p: 2, borderRadius: 2, bgcolor: 'action.hover', textAlign: 'center' }}
    >
      <Typography variant="h4"
fontWeight={800}
color={color}>
        {value.toLocaleString('es')}
      </Typography>
      <Typography variant="caption"
color="text.secondary"
display="block">
        {label}
      </Typography>
      {pct !== undefined && (
        <Typography variant="caption"
fontWeight={600}
color={color}>
          {pct}%
        </Typography>
      )}
    </Paper>
  );
}

function StatusChip({ status }: { status: string }) {
  const cfg = SMS_STATUS[status];
  return <Chip label={cfg?.label ?? status}
color={cfg?.color ?? 'default'}
icon={cfg?.icon}
size="small"
sx={chipSx} />;
}

function PhoneValidity({ row }: { row: SmsAuditRow }) {
  const icon =
    row.isPhoneValid === true ? <CheckCircle fontSize="small"
color="success" />
    : row.isPhoneValid === false ? <ErrorOutline fontSize="small"
color="error" />
    : <HelpOutline fontSize="small"
color="disabled" />;
  return (
    <Tooltip title={row.phoneValidationReason ?? ''}
placement="top">
      <Box display="flex"
alignItems="center"
gap={0.5}>
        {icon}
        <Typography variant="caption"
color="text.secondary">
          {phoneValidLabel(row.isPhoneValid)}
        </Typography>
      </Box>
    </Tooltip>
  );
}

/** Números registrados por las cajeras en el rango y qué pasó con su SMS de registro. */
export default function SmsAuditPanel({ storeId, storeName, startDate, endDate }: Props) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<SmsFilter>('all');
  const [page, setPage] = useState(0);

  const { data, isLoading, isError, refetch, isFetching } = useSmsAudit({ storeId, startDate, endDate });
  const exportXlsx = useMutation({
    mutationFn: () => exportSmsAuditXlsx(data, { startDate, endDate, storeName }),
    onError: () => toast.error('No se pudo generar el archivo. Inténtalo de nuevo.'),
  });

  const rows = data?.rows;
  const filtered = useMemo(
    () =>
      (rows ?? []).filter(
        (r) => matchesSmsFilter(r, filter) && (!search || r.phone.includes(search) || textHas(r.cashierName, search))
      ),
    [rows, search, filter]
  );
  // Al cambiar de rango puede haber menos páginas que la que estaba abierta.
  const safePage = Math.min(page, Math.max(0, Math.ceil(filtered.length / ROWS_PER_PAGE) - 1));
  const pageRows = filtered.slice(safePage * ROWS_PER_PAGE, (safePage + 1) * ROWS_PER_PAGE);

  if (isLoading) {
    return (
      <Box display="flex"
alignItems="center"
gap={2}
p={4}>
        <CircularProgress size={24} />
        <Typography color="text.secondary">Cargando auditoría SMS…</Typography>
      </Box>
    );
  }

  if (isError) {
    return (
      <Box p={4}>
        <Typography color="error">No se pudo cargar la auditoría SMS.</Typography>
        <Button onClick={() => refetch()}
sx={{ mt: 1 }}>
          Reintentar
        </Button>
      </Box>
    );
  }

  const summary = data?.summary;

  return (
    <Box>
      <Stack direction="row"
alignItems="center"
justifyContent="space-between"
flexWrap="wrap"
gap={2}
mb={3}>
        <Box>
          <Typography variant="h6"
fontWeight={700}
gutterBottom>
            Auditoría de validación SMS
          </Typography>
          <Typography variant="body2"
color="text.secondary">
            Números registrados del <strong>{formatRangeLabel({ start: startDate, end: endDate })}</strong>,
            incluidos los que no recibieron SMS.
          </Typography>
        </Box>
        <Stack direction="row"
gap={1}>
          <Button variant="outlined"
size="small"
startIcon={<Refresh />}
onClick={() => refetch()}
disabled={isFetching}>
            {isFetching ? 'Actualizando…' : 'Actualizar'}
          </Button>
          <Button
            variant="contained"
            size="small"
            startIcon={exportXlsx.isPending ? <CircularProgress size={14}
color="inherit" /> : <Download />}
            onClick={() => exportXlsx.mutate()}
            disabled={!rows?.length || exportXlsx.isPending}
            sx={{ fontWeight: 700 }}
          >
            {exportXlsx.isPending ? 'Exportando…' : 'Exportar XLSX'}
          </Button>
        </Stack>
      </Stack>

      {summary && (
        <Stack direction="row"
flexWrap="wrap"
gap={2}
mb={3}>
          <SummaryCard label="Total"
value={summary.total}
color="text.primary" />
          <SummaryCard label="Entregados"
value={summary.delivered}
pct={summary.deliveredPct}
color="success.main" />
          <SummaryCard label="Pendientes"
value={summary.pending}
color="warning.main" />
          <SummaryCard label="Fallidos"
value={summary.failed}
pct={summary.failedPct}
color="error.main" />
          <SummaryCard label="Sin SMS"
value={summary.noSms}
pct={summary.noSmsPct}
color="text.disabled" />
          <SummaryCard label="Inválidos"
value={summary.invalid}
pct={summary.invalidPct}
color="error.main" />
        </Stack>
      )}

      {summary?.lastCampaignTitle && (
        <Box
          sx={(theme) => ({
            mb: 2,
            px: 2,
            py: 1,
            borderRadius: 1.5,
            bgcolor: tint(theme, 'info', 0.07),
            border: `1px solid ${tintBorder(theme, 'info', 0.2)}`,
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            flexWrap: 'wrap',
          })}
        >
          <SmsOutlined sx={{ fontSize: 15, color: 'info.main' }} />
          <Typography variant="caption"
color="text.secondary">
            Cruce con la última campaña:
          </Typography>
          <Typography variant="caption"
fontWeight={700}
color="info.main">
            {summary.lastCampaignTitle}
          </Typography>
          <Typography variant="caption"
color="text.disabled"
sx={{ ml: 'auto' }}>
            {summary.campaignFound} números encontrados · {summary.campaignDelivered} entregados ·{' '}
            {summary.campaignFailed} fallidos
          </Typography>
        </Box>
      )}

      <Divider sx={{ mb: 2 }} />

      <Stack direction="row"
flexWrap="wrap"
gap={2}
alignItems="center"
mb={2}>
        <TextField
          size="small"
          placeholder="Buscar teléfono o cajera…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(0);
          }}
          sx={{ minWidth: 240 }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <Search fontSize="small" />
              </InputAdornment>
            ),
          }}
        />
        <Stack direction="row"
gap={0.5}
flexWrap="wrap">
          {SMS_FILTERS.map((option) => {
            const selected = filter === option.value;
            return (
              <Chip
                key={option.value}
                label={option.value === 'all' ? `Todos (${rows?.length ?? 0})` : option.label}
                color={selected ? option.color : 'default'}
                variant={selected ? 'filled' : 'outlined'}
                size="small"
                icon={option.icon}
                onClick={() => {
                  setFilter(option.value);
                  setPage(0);
                }}
                sx={{ fontWeight: selected ? 700 : 400 }}
              />
            );
          })}
        </Stack>
      </Stack>

      <TableContainer component={Paper}
variant="outlined"
sx={{ borderRadius: 2, overflow: 'hidden' }}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ bgcolor: 'action.hover' }}>
              <TableCell sx={headCellSx}>Teléfono</TableCell>
              <TableCell sx={headCellSx}>Cajera</TableCell>
              <TableCell sx={headCellSx}>SMS de registro</TableCell>
              <TableCell sx={headCellSx}>Última campaña</TableCell>
              <TableCell sx={headCellSx}>Teléfono válido</TableCell>
              <TableCell sx={headCellSx}>Fecha de registro</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {pageRows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6}
align="center"
sx={{ py: 4, color: 'text.secondary' }}>
                  No hay registros con los filtros aplicados.
                </TableCell>
              </TableRow>
            ) : (
              pageRows.map((row) => (
                <TableRow key={row.participantId}
hover
sx={{ '&:last-child td': { border: 0 } }}>
                  <TableCell>
                    <Typography variant="body2"
fontFamily="monospace"
fontWeight={600}>
                      {row.phone}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">{row.cashierName}</Typography>
                  </TableCell>
                  <TableCell>
                    <StatusChip status={row.smsStatus in SMS_STATUS ? row.smsStatus : 'no_sms'} />
                  </TableCell>
                  <TableCell>
                    {row.campaignStatus ? (
                      <Tooltip title={row.campaignErrorMsg ?? ''}
placement="top">
                        <span>
                          <StatusChip status={row.campaignStatus} />
                        </span>
                      </Tooltip>
                    ) : (
                      <Typography variant="caption"
color="text.disabled">
                        –
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    <PhoneValidity row={row} />
                  </TableCell>
                  <TableCell>
                    <Typography variant="caption"
color="text.secondary">
                      {row.registeredAt ? format(new Date(row.registeredAt), 'dd/MM/yy HH:mm') : '–'}
                    </Typography>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        <TablePagination
          component="div"
          count={filtered.length}
          page={safePage}
          rowsPerPage={ROWS_PER_PAGE}
          onPageChange={(_, next) => setPage(next)}
          rowsPerPageOptions={[ROWS_PER_PAGE]}
          labelDisplayedRows={({ from, to, count }) => `${from}–${to} de ${count}`}
          sx={{ borderTop: '1px solid', borderColor: 'divider' }}
        />
      </TableContainer>
    </Box>
  );
}
