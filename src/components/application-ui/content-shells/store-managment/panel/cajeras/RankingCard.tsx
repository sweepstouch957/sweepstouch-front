'use client';

import SearchRounded from '@mui/icons-material/SearchRounded';
import {
  Box,
  Button,
  ButtonBase,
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
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { invalidRateColor, rankOf } from '@/components/application-ui/tables/cashiers/cashier-helpers';
import { formatPhone } from '@/components/lists-analytics/people';
import { useCashierRanking } from '@/hooks/fetching/cashiers/useCashiers';
import { useDebouncedValue } from '@/hooks/useDebounceValue';
import type { CashierRankingItem } from '@/services/cashier.service';
import { EmptyBlock, kitButton, PanelCard, StatusPill } from '../../panel-kit';
import { CashierDetailDialog } from './CashierDetailDialog';
import { PrizeCell } from './PrizeCell';
import { kitHintSx, kitPaginationSx, kitSearchSx, kitTableSx, kitTitleSx } from './table-kit';
import { usePayReward, usePrizes } from './use-prizes';
import { registrationsOf, TEAM_PAGE_SIZE, useTeam, validPercent } from './use-team';

interface Props {
  storeId: string;
  /** Período de la sección, días locales 'YYYY-MM-DD'. */
  startDate: string;
  endDate: string;
}

const SEARCH_ID = 'cajeras-buscar';
const numberCell = { fontVariantNumeric: 'tabular-nums' } as const;

const nameOf = (row: CashierRankingItem) => row.name?.trim() || 'Sin nombre';

/** «96%» en verde, ámbar o rojo según cuántos números inválidos registró. */
function ValidShare({ audit }: { audit: CashierRankingItem['phoneAudit'] }) {
  const percent = validPercent(audit);
  if (percent === null) return <Box sx={{ color: 'text.disabled' }}>—</Box>;
  return (
    <Box
      sx={{ fontWeight: 700, color: `${invalidRateColor(100 - percent)}.dark` }}
      title={`${audit?.validPhones ?? 0} válidos · ${audit?.invalidPhones ?? 0} inválidos · ${audit?.unknownPhones ?? 0} sin revisar`}
    >
      {percent}%
    </Box>
  );
}

/** Ranking del período. El orden lo pone el backend (por puntos); la fila abre el detalle. */
export function RankingCard({ storeId, startDate, endDate }: Props) {
  const [search, setSearch] = useState('');
  const q = useDebouncedValue(search.trim(), 350);
  const [page, setPage] = useState(0);
  const [limit, setLimit] = useState(TEAM_PAGE_SIZE);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const ranking = useCashierRanking({
    startDate,
    endDate,
    storeId: storeId || undefined,
    q: q || undefined,
    page: page + 1,
    limit,
  });
  const team = useTeam(storeId, startDate, endDate);
  const rows = ranking.data?.data ?? [];
  const total = ranking.data?.totalCashiers ?? 0;
  const prizes = usePrizes(
    storeId,
    rows.map((row) => row.cashierId)
  );
  const { askPay, isPaying } = usePayReward();
  const selected = rows.find((row) => row.cashierId === selectedId);

  /** Buscando, el backend sólo ordena las coincidencias: el puesto real sale del equipo completo. */
  const rankFor = (row: CashierRankingItem, index: number) =>
    team.rankById.get(row.cashierId) ?? (q ? null : rankOf(page, limit, index));

  return (
    <PanelCard aria-labelledby="cajeras-ranking-titulo">
      <Stack
        direction="row"
        flexWrap="wrap"
        alignItems="center"
        gap={1.25}
        sx={{ px: 2, py: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}
      >
        <Typography
          id="cajeras-ranking-titulo"
          component="h2"
          sx={{ ...kitTitleSx, flex: '1 1 160px' }}
        >
          Ranking del período
        </Typography>
        <Box sx={{ flex: '1 1 240px', minWidth: 0, maxWidth: 380 }}>
          <TextField
            id={SEARCH_ID}
            type="search"
            fullWidth
            placeholder="Buscar por nombre o teléfono…"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(0);
            }}
            inputProps={{ 'aria-label': 'Buscar cajera' }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchRounded sx={{ fontSize: 18, color: 'text.disabled' }} />
                </InputAdornment>
              ),
            }}
            sx={kitSearchSx}
          />
        </Box>
      </Stack>

      {ranking.isError ? (
        <Stack
          alignItems="center"
          gap={1}
          sx={{ px: 2, py: 3 }}
        >
          <Typography
            role="alert"
            sx={{ fontSize: 13, color: 'error.main' }}
          >
            No se pudo cargar el ranking. Cambia el período o vuelve a intentarlo.
          </Typography>
          <Button
            sx={kitButton.outline}
            onClick={() => ranking.refetch()}
          >
            Reintentar
          </Button>
        </Stack>
      ) : ranking.isLoading ? (
        <Typography sx={{ ...kitHintSx, px: 2, py: 3 }}>Cargando el ranking…</Typography>
      ) : !rows.length ? (
        <EmptyBlock
          title={q ? 'Ninguna cajera coincide' : 'Todavía no hay cajeras'}
          hint={q ? 'Prueba con otro nombre o teléfono.' : 'Crea la primera con «Nueva cajera».'}
        />
      ) : (
        <TableContainer sx={{ opacity: ranking.isPlaceholderData ? 0.6 : 1 }}>
          <Table sx={{ ...kitTableSx, minWidth: 780 }}>
            <TableHead>
              <TableRow>
                <TableCell sx={{ width: '7%' }}>N.º</TableCell>
                <TableCell sx={{ width: '28%' }}>Cajera</TableCell>
                <TableCell sx={{ width: '13%' }}>Código</TableCell>
                <TableCell
                  align="right"
                  sx={{ width: '12%' }}
                >
                  Registros
                </TableCell>
                <TableCell
                  align="right"
                  sx={{ width: '11%' }}
                >
                  Nuevos
                </TableCell>
                <TableCell
                  align="right"
                  sx={{ width: '11%' }}
                >
                  Válidos
                </TableCell>
                <TableCell sx={{ width: '18%' }}>Premio</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((row, index) => {
                const name = nameOf(row);
                const pending = prizes.get(row.cashierId)?.pending[0];
                return (
                  <TableRow
                    key={row.cashierId}
                    hover
                    onClick={() => setSelectedId(row.cashierId)}
                    sx={{ cursor: 'pointer' }}
                  >
                    <TableCell sx={{ fontWeight: 700 }}>{rankFor(row, index) ?? '—'}</TableCell>
                    <TableCell
                      component="th"
                      scope="row"
                    >
                      <Stack
                        direction="row"
                        alignItems="center"
                        gap={1}
                      >
                        <ButtonBase
                          aria-label={`Ver detalle de ${name}`}
                          sx={{ fontSize: 13.5, fontWeight: 700, textAlign: 'left', borderRadius: 1 }}
                        >
                          {name}
                        </ButtonBase>
                        {!row.active && <StatusPill label="Inactiva" />}
                      </Stack>
                      {row.phoneNumber && (
                        <Box sx={{ fontSize: 12.5, color: 'text.secondary' }}>{formatPhone(row.phoneNumber)}</Box>
                      )}
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>{row.accessCode || '—'}</TableCell>
                    <TableCell
                      align="right"
                      sx={{ ...numberCell, fontWeight: 700 }}
                    >
                      {registrationsOf(row).toLocaleString('es')}
                    </TableCell>
                    <TableCell
                      align="right"
                      sx={numberCell}
                    >
                      {(row.newNumbers ?? 0).toLocaleString('es')}
                    </TableCell>
                    <TableCell
                      align="right"
                      sx={numberCell}
                    >
                      <ValidShare audit={row.phoneAudit} />
                    </TableCell>
                    <TableCell>
                      <PrizeCell
                        prize={prizes.get(row.cashierId)}
                        cashierName={name}
                        disabled={isPaying}
                        onPay={() => pending && askPay(name, pending)}
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {total > 10 && (
        <TablePagination
          component="div"
          count={total}
          page={page}
          onPageChange={(_, next) => setPage(next)}
          rowsPerPage={limit}
          onRowsPerPageChange={(event) => {
            setLimit(parseInt(event.target.value, 10));
            setPage(0);
          }}
          rowsPerPageOptions={[10, TEAM_PAGE_SIZE, 50]}
          labelRowsPerPage="Filas por página"
          labelDisplayedRows={({ from, to, count }) => `${from}–${to} de ${count}`}
          sx={kitPaginationSx}
        />
      )}

      <Typography
        sx={{ ...kitHintSx, px: 2, py: 1.25, bgcolor: 'action.hover', borderTop: '1px solid', borderColor: 'divider' }}
      >
        El puesto se calcula con todas las cajeras, no por página, según sus puntos: 1 por cada número nuevo,
        medio por cada uno que ya estaba y los que suma por referidos. Toca una fila para ver su detalle día por
        día.
      </Typography>

      {/* Se monta sólo con una cajera elegida: cerrado no consulta ni refresca nada. */}
      {selected && (
        <CashierDetailDialog
          cashier={selected}
          rank={team.rankById.get(selected.cashierId)}
          startDate={startDate}
          endDate={endDate}
          storeId={storeId}
          onClose={() => setSelectedId(null)}
        />
      )}
    </PanelCard>
  );
}
