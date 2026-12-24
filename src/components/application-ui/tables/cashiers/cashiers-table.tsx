'use client';

import * as React from 'react';
import AddIcon from '@mui/icons-material/Add';
import CancelRounded from '@mui/icons-material/CancelRounded';
import CheckCircleRounded from '@mui/icons-material/CheckCircleRounded';
import EmojiEventsTwoToneIcon from '@mui/icons-material/EmojiEventsTwoTone';
import HourglassEmptyRounded from '@mui/icons-material/HourglassEmptyRounded';
import SearchIcon from '@mui/icons-material/Search';
import VisibilityIcon from '@mui/icons-material/Visibility';
import {
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  IconButton,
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
  type Theme,
} from '@mui/material';
import { useCashierRanking } from '@/hooks/fetching/cashiers/useCashiers';
import { useDebouncedValue } from '@/hooks/useDebounceValue';
import { tint, toneText } from '@/theme/semantic';
import { formatPoints, invalidRateColor, rankOf, type PhoneAudit } from './cashier-helpers';
import { CreateCashierDialog } from './CreateCashierDialog';
import CashierDetailsDialog from './modal';

export interface CashiersTableProps {
  storeId?: string;
  /** Rango del panel, días locales 'YYYY-MM-DD'. */
  startDate: string;
  endDate: string;
  active?: boolean;
}

const MEDAL_COLORS = ['warning', 'secondary', 'info'] as const;
const pointsChipSx = (theme: Theme) => ({
  bgcolor: tint(theme, 'primary'),
  color: toneText(theme, 'primary'),
  fontWeight: 800,
});
const auditChipSx = { height: 22, '& .MuiChip-label': { px: 0.75, fontSize: '0.7rem' } } as const;

/** Chip de inválidos: gris si la tasa es sana, ámbar o rojo si no. */
const invalidChipColor = (percent: number) => {
  const color = invalidRateColor(percent);
  return color === 'success' ? 'default' : color;
};

function PhoneAuditSummary({ audit }: { audit: PhoneAudit }) {
  return (
    <>
      <Chip
        size="small"
        icon={<CheckCircleRounded fontSize="small" />}
        label={`Teléfonos válidos: ${audit.validPhones}`}
        color="success"
        variant="outlined"
      />
      <Chip
        size="small"
        icon={<CancelRounded fontSize="small" />}
        label={`Inválidos: ${audit.invalidPhones} (${audit.invalidPercent}%)`}
        color={invalidChipColor(audit.invalidPercent)}
        variant="outlined"
      />
      {audit.unknownPhones > 0 && (
        <Chip
          size="small"
          icon={<HourglassEmptyRounded fontSize="small" />}
          label={`Sin validar: ${audit.unknownPhones}`}
          variant="outlined"
        />
      )}
    </>
  );
}

/** Ranking de cajeras del rango: el orden y los puntos vienen del backend. */
export default function CashiersTable({ storeId, startDate, endDate, active }: CashiersTableProps) {
  const [search, setSearch] = React.useState('');
  const q = useDebouncedValue(search.trim(), 350);
  const [page, setPage] = React.useState(0);
  const [limit, setLimit] = React.useState(10);
  const [createOpen, setCreateOpen] = React.useState(false);
  const [selectedId, setSelectedId] = React.useState<string | null>(null);

  const { data, isLoading, isFetching, isError } = useCashierRanking({
    startDate,
    endDate,
    storeId: storeId || undefined,
    active,
    q: q || undefined,
    page: page + 1,
    limit,
  });

  const rows = data?.data ?? [];
  const totalCashiers = data?.totalCashiers ?? 0;
  const selected = rows.find((r) => r.cashierId === selectedId);
  // Con búsqueda el backend ordena sólo las coincidencias: el puesto ya no es el del ranking.
  const showMedals = !q;

  return (
    <>
      <Card sx={{ borderRadius: 3, overflow: 'hidden' }}>
        <CardContent>
          <Stack direction="row"
alignItems="center"
justifyContent="space-between"
gap={2}
flexWrap="wrap">
            <Typography variant="h5"
fontWeight={700}>
              Ranking de cajeras
            </Typography>
            <Stack direction="row"
gap={2}
flexWrap="wrap"
alignItems="center">
              <TextField
                placeholder="Buscar por nombre, teléfono o email"
                size="small"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(0);
                }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon />
                    </InputAdornment>
                  ),
                }}
              />
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={() => setCreateOpen(true)}
                disabled={!storeId}
              >
                Nueva cajera
              </Button>
            </Stack>
          </Stack>

          <Stack direction="row"
gap={1.5}
sx={{ mt: 1.5 }}
flexWrap="wrap"
alignItems="center">
            <Chip label={`Total cajeras: ${totalCashiers}`}
size="small" />
            {typeof data?.totals?.totalPoints === 'number' && (
              <Chip size="small"
label={`Puntos generales: ${formatPoints(data.totals.totalPoints)}`}
sx={pointsChipSx} />
            )}
            {data?.phoneAudit && data.phoneAudit.totalRegistered > 0 && (
              <PhoneAuditSummary audit={data.phoneAudit} />
            )}
            {isFetching && (
              <Stack direction="row"
alignItems="center"
gap={1}>
                <CircularProgress size={14} />
                <Typography variant="caption"
color="text.secondary">
                  {isLoading ? 'Cargando…' : 'Actualizando…'}
                </Typography>
              </Stack>
            )}
          </Stack>

          {isError && (
            <Typography variant="caption"
color="error"
sx={{ mt: 1, display: 'block' }}>
              No se pudo cargar el ranking. Cambia el rango o vuelve a intentarlo.
            </Typography>
          )}

          <Divider sx={{ my: 2 }} />

          <TableContainer component={Paper}>
            <Table stickyHeader
size="small">
              <TableHead>
                <TableRow>
                  <TableCell sx={{ width: 64 }}>#</TableCell>
                  <TableCell>Nombre</TableCell>
                  <TableCell>Código</TableCell>
                  <TableCell align="right">Registros</TableCell>
                  <TableCell align="right">Puntos generales</TableCell>
                  <TableCell align="right">Puntos por referidos</TableCell>
                  <TableCell align="right">Teléfonos válidos / inválidos</TableCell>
                  <TableCell align="center"
sx={{ width: 64 }} />
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((row, index) => {
                  const rank = rankOf(page, limit, index);
                  const medal = showMedals ? MEDAL_COLORS[rank - 1] : undefined;
                  return (
                    <TableRow key={row.cashierId}
hover>
                      <TableCell>
                        <Chip
                          size="small"
                          label={rank}
                          color={medal ?? 'default'}
                          icon={medal ? <EmojiEventsTwoToneIcon fontSize="small" /> : undefined}
                        />
                      </TableCell>
                      <TableCell>{row.name?.trim() || '—'}</TableCell>
                      <TableCell>
                        <Typography variant="caption"
color="text.secondary">
                          {row.accessCode ?? '—'}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Typography variant="body2"
fontWeight={700}>
                          {row.count ?? 0}
                        </Typography>
                        {(row.referralNumbers ?? 0) > 0 && (
                          <Typography variant="caption"
color="text.secondary">
                            {row.referralNumbers} por referidos
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell align="right">
                        <Typography variant="body2"
fontWeight={800}>
                          {formatPoints(row.totalPoints)} pts
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Chip size="small"
label={`+${row.referralPoints ?? 0} pts`}
sx={pointsChipSx} />
                      </TableCell>
                      <TableCell align="right">
                        {row.phoneAudit ? (
                          <Stack direction="row"
spacing={0.5}
justifyContent="flex-end">
                            <Chip
                              size="small"
                              icon={<CheckCircleRounded fontSize="small" />}
                              label={row.phoneAudit.validPhones}
                              color="success"
                              variant="outlined"
                              sx={auditChipSx}
                            />
                            <Chip
                              size="small"
                              icon={<CancelRounded fontSize="small" />}
                              label={row.phoneAudit.invalidPhones}
                              color={invalidChipColor(row.phoneAudit.invalidPercent)}
                              variant="outlined"
                              sx={auditChipSx}
                            />
                          </Stack>
                        ) : (
                          '—'
                        )}
                      </TableCell>
                      <TableCell align="center">
                        <Tooltip title="Ver detalles">
                          <IconButton
                            size="small"
                            color="primary"
                            aria-label={`Ver detalles de ${row.name ?? 'la cajera'}`}
                            onClick={() => setSelectedId(row.cashierId)}
                          >
                            <VisibilityIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  );
                })}

                {!rows.length && !isFetching && (
                  <TableRow>
                    <TableCell colSpan={8}>
                      <Typography textAlign="center"
py={3}
color="text.secondary">
                        {q ? 'Ninguna cajera coincide con la búsqueda.' : 'No hay cajeras con registros en este rango.'}
                      </Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>

          <TablePagination
            component="div"
            count={totalCashiers}
            page={page}
            onPageChange={(_, next) => setPage(next)}
            rowsPerPage={limit}
            onRowsPerPageChange={(e) => {
              setLimit(parseInt(e.target.value, 10));
              setPage(0);
            }}
            rowsPerPageOptions={[5, 10, 15, 25, 50]}
            labelRowsPerPage="Filas por página"
            labelDisplayedRows={({ from, to, count }) => `${from}–${to} de ${count}`}
          />
        </CardContent>
      </Card>

      {createOpen && storeId && (
        <CreateCashierDialog
          storeId={storeId}
          onCreated={() => setPage(0)}
          onClose={() => setCreateOpen(false)}
        />
      )}

      {/* Se monta sólo con una cajera elegida: cerrado no consulta ni refresca nada. */}
      {selected && (
        <CashierDetailsDialog
          cashier={selected}
          startDate={startDate}
          endDate={endDate}
          storeId={storeId}
          onClose={() => setSelectedId(null)}
        />
      )}
    </>
  );
}
