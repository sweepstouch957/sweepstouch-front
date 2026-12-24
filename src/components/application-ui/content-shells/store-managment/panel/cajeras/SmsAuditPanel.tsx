'use client';

import DownloadRounded from '@mui/icons-material/DownloadRounded';
import RefreshRounded from '@mui/icons-material/RefreshRounded';
import SearchRounded from '@mui/icons-material/SearchRounded';
import {
  Box,
  Button,
  CircularProgress,
  IconButton,
  InputAdornment,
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
import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { phoneValidLabel } from '@/components/application-ui/tables/cashiers/cashier-helpers';
import { formatPhone } from '@/components/lists-analytics/people';
import { useSmsAudit } from '@/hooks/fetching/cashiers/useCashiers';
import type { SmsAuditRow, SmsAuditSummary } from '@/services/cashier.service';
import { textHas } from '@/utils/text';
import { EmptyBlock, FilterPill, kitButton, PanelCard, StatusPill } from '../../panel-kit';
import { formatWhen } from './period';
import { exportSmsAuditXlsx } from './sms-audit-export';
import {
  countByFilter,
  INVALID_NUMBER,
  matchesSmsFilter,
  SMS_FILTERS,
  SMS_STATUS,
  type SmsFilter,
} from './sms-audit-status';
import { kitHintSx, kitPaginationSx, kitSearchSx, kitTableSx } from './table-kit';

interface Props {
  storeId: string;
  storeName?: string;
  /** Período de la sección, días locales 'YYYY-MM-DD'. */
  startDate: string;
  endDate: string;
}

const ROWS_PER_PAGE = 25;
const count = (value: number) => value.toLocaleString('es');

function StatusBadge({ status }: { status: string }) {
  const cfg = SMS_STATUS[status];
  return (
    <StatusPill
      label={cfg?.label ?? status}
      tone={cfg?.tone ?? 'neutral'}
    />
  );
}

/** El mensaje de bienvenida del número y, si el teléfono no sirve, el aviso al lado. */
function WelcomeMessage({ row }: { row: SmsAuditRow }) {
  return (
    <Stack
      direction="row"
      flexWrap="wrap"
      gap={0.75}
    >
      <StatusBadge status={row.smsStatus in SMS_STATUS ? row.smsStatus : 'no_sms'} />
      {row.isPhoneValid === false && (
        <Tooltip
          title={row.phoneValidationReason ?? ''}
          placement="top"
        >
          <span>
            <StatusPill
              label={INVALID_NUMBER.label}
              tone={INVALID_NUMBER.tone}
            />
          </span>
        </Tooltip>
      )}
    </Stack>
  );
}

/** Los porcentajes del período en una línea, y el cruce con la última campaña si lo hay. */
function QualitySummary({ summary }: { summary: SmsAuditSummary }) {
  return (
    <Box sx={{ px: 2, py: 1.25, borderBottom: '1px solid', borderColor: 'divider' }}>
      <Typography sx={kitHintSx}>
        De {count(summary.total)} números registrados: {summary.deliveredPct}% recibió su mensaje,{' '}
        {summary.failedPct}% falló, {summary.noSmsPct}% no tuvo mensaje y {summary.invalidPct}% tiene un número
        inválido.
      </Typography>
      {summary.lastCampaignTitle && (
        <Typography sx={kitHintSx}>
          En la última campaña («{summary.lastCampaignTitle}») estaban {count(summary.campaignFound)} de estos
          números: {count(summary.campaignDelivered)} la recibieron y {count(summary.campaignFailed)} fallaron.
        </Typography>
      )}
    </Box>
  );
}

/** Calidad de los números: qué pasó con el mensaje de bienvenida de cada teléfono registrado. */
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
  const counts = useMemo(() => countByFilter(rows ?? []), [rows]);
  const filtered = useMemo(() => {
    // El teléfono se busca por sus dígitos: así vale escribirlo con o sin paréntesis y guiones.
    const digits = search.replace(/\D/g, '');
    return (rows ?? []).filter(
      (r) =>
        matchesSmsFilter(r, filter) &&
        (!search.trim() ||
          (digits !== '' && r.phone.replace(/\D/g, '').includes(digits)) ||
          textHas(r.cashierName, search))
    );
  }, [rows, search, filter]);
  // Al cambiar de período puede haber menos páginas que la que estaba abierta.
  const safePage = Math.min(page, Math.max(0, Math.ceil(filtered.length / ROWS_PER_PAGE) - 1));
  const pageRows = filtered.slice(safePage * ROWS_PER_PAGE, (safePage + 1) * ROWS_PER_PAGE);
  const showCampaign = Boolean(data?.summary?.lastCampaignTitle);

  if (isLoading) {
    return (
      <PanelCard sx={{ p: 2.5, display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <CircularProgress size={18} />
        <Typography sx={kitHintSx}>Cargando los números del período…</Typography>
      </PanelCard>
    );
  }

  if (isError) {
    return (
      <PanelCard sx={{ p: 2.5 }}>
        <Typography
          role="alert"
          sx={{ fontSize: 13, color: 'error.main' }}
        >
          No se pudo cargar la calidad de los números.
        </Typography>
        <Button
          sx={{ ...kitButton.outline, mt: 1 }}
          onClick={() => refetch()}
        >
          Reintentar
        </Button>
      </PanelCard>
    );
  }

  return (
    <PanelCard aria-label="Calidad de los números">
      <Stack
        direction="row"
        flexWrap="wrap"
        alignItems="center"
        gap={1}
        sx={{ px: 2, py: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}
      >
        <Stack
          direction="row"
          flexWrap="wrap"
          gap={0.75}
          role="group"
          aria-label="Filtrar por estado del mensaje"
        >
          {SMS_FILTERS.map((option) => (
            <FilterPill
              key={option.value}
              label={`${option.label} (${count(counts[option.value])})`}
              active={filter === option.value}
              onClick={() => {
                setFilter(option.value);
                setPage(0);
              }}
            />
          ))}
        </Stack>
        <Box sx={{ flex: '1 1 20px' }} />
        <TextField
          type="search"
          placeholder="Buscar teléfono o cajera…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(0);
          }}
          inputProps={{ 'aria-label': 'Buscar teléfono o cajera' }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchRounded sx={{ fontSize: 18, color: 'text.disabled' }} />
              </InputAdornment>
            ),
          }}
          sx={{ ...kitSearchSx, flex: '1 1 200px', maxWidth: 280 }}
        />
        <Tooltip title={isFetching ? 'Actualizando…' : 'Actualizar'}>
          <span>
            <IconButton
              aria-label="Actualizar"
              onClick={() => refetch()}
              disabled={isFetching}
              sx={{ width: 40, height: 40, borderRadius: '12px', border: '1px solid', borderColor: 'divider' }}
            >
              <RefreshRounded sx={{ fontSize: 18 }} />
            </IconButton>
          </span>
        </Tooltip>
        <Button
          sx={kitButton.outline}
          startIcon={
            exportXlsx.isPending ? (
              <CircularProgress
                size={14}
                color="inherit"
              />
            ) : (
              <DownloadRounded sx={{ fontSize: 18 }} />
            )
          }
          onClick={() => exportXlsx.mutate()}
          disabled={!rows?.length || exportXlsx.isPending}
        >
          {exportXlsx.isPending ? 'Exportando…' : 'Exportar a Excel'}
        </Button>
      </Stack>

      {data?.summary && data.summary.total > 0 && <QualitySummary summary={data.summary} />}

      {pageRows.length === 0 ? (
        <EmptyBlock
          title={rows?.length ? 'Ningún número con ese filtro' : 'Sin números en este período'}
          hint={
            rows?.length
              ? 'Prueba con otro estado o borra la búsqueda.'
              : 'Acá aparece cada teléfono que registren las cajeras.'
          }
        />
      ) : (
        <TableContainer>
          <Table sx={{ ...kitTableSx, minWidth: 680 }}>
            <TableHead>
              <TableRow>
                <TableCell>Teléfono</TableCell>
                <TableCell>Cajera</TableCell>
                <TableCell>Mensaje de bienvenida</TableCell>
                {showCampaign && <TableCell>Última campaña</TableCell>}
                <TableCell>Registrado</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {pageRows.map((row) => (
                <TableRow key={row.participantId}>
                  <TableCell
                    component="th"
                    scope="row"
                    sx={{ fontWeight: 700 }}
                    title={`Teléfono ${phoneValidLabel(row.isPhoneValid).toLowerCase()}`}
                  >
                    {formatPhone(row.phone)}
                  </TableCell>
                  <TableCell>{row.cashierName}</TableCell>
                  <TableCell>
                    <WelcomeMessage row={row} />
                  </TableCell>
                  {showCampaign && (
                    <TableCell>
                      {row.campaignStatus ? (
                        <Tooltip
                          title={row.campaignErrorMsg ?? ''}
                          placement="top"
                        >
                          <span>
                            <StatusBadge status={row.campaignStatus} />
                          </span>
                        </Tooltip>
                      ) : (
                        <Box sx={{ color: 'text.disabled' }}>—</Box>
                      )}
                    </TableCell>
                  )}
                  <TableCell sx={{ color: 'text.secondary', whiteSpace: 'nowrap' }}>
                    {formatWhen(row.registeredAt)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {filtered.length > ROWS_PER_PAGE && (
        <TablePagination
          component="div"
          count={filtered.length}
          page={safePage}
          rowsPerPage={ROWS_PER_PAGE}
          onPageChange={(_, next) => setPage(next)}
          rowsPerPageOptions={[ROWS_PER_PAGE]}
          labelDisplayedRows={({ from, to, count: all }) => `${from}–${to} de ${all}`}
          sx={kitPaginationSx}
        />
      )}
    </PanelCard>
  );
}
