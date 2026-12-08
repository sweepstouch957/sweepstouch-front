'use client';

// Cuadre MES A MES contra QuickBooks, con arrastre:
//   pendiente al cierre = pendiente al inicio + lo que dio el sistema − lo que se facturó
// Lo facturado es QuickBooks por fecha de factura (igual a su P&L), así que el mes siempre cuadra y
// lo que falta (o sobra) queda a la vista, por tienda.
import { money } from '@/components/application-ui/content-shells/qbo-receivables/constants';
import { EmptyBlock } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { QboMonthlyRow, QboMonthlyStore, QboRollKey } from '@/services/qbo.service';
import { useQboMonthly } from '@hooks/fetching/qbo/useQbo';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import {
  Alert,
  Box,
  Chip,
  InputAdornment,
  LinearProgress,
  Paper,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from '@mui/material';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';

const ROLL: { key: QboRollKey; label: string }[] = [
  { key: 'membership', label: 'Membresía' },
  { key: 'campaigns', label: 'Campañas' },
  { key: 'optin', label: 'Opt-in' },
];
const TOLERANCE = 99; // una semana de membresía
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const monthLabel = (m: string) => `${MONTHS[Number(m.slice(5)) - 1]} ${m.slice(0, 4)}`;
const nyMonth = (back = 0) => {
  const d = new Date(
    new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' }) + 'T12:00:00Z'
  );
  d.setUTCMonth(d.getUTCMonth() - back);
  return d.toISOString().slice(0, 7);
};
const signed = (v: number) => `${v > 0 ? '+' : ''}${money(v)}`;

type Filter = 'falta' | 'sobra' | 'todas';

/** Celda "devengado / facturado" de un balde. */
function Pair({ earned, billed }: { earned: number; billed: number }) {
  const diff = earned - billed;
  return (
    <Tooltip title={`Sistema ${money(earned)} · QuickBooks ${money(billed)}`}>
      <Box sx={{ whiteSpace: 'nowrap' }}>
        <Typography variant="body2">{money(billed)}</Typography>
        <Typography
          variant="caption"
          color={
            Math.abs(diff) <= TOLERANCE ? 'text.secondary' : diff > 0 ? 'warning.main' : 'info.main'
          }
        >
          sistema {money(earned)}
        </Typography>
      </Box>
    </Tooltip>
  );
}

function MonthsTable({
  rows,
  selected,
  onSelect,
}: {
  rows: QboMonthlyRow[];
  selected: string;
  onSelect: (m: string) => void;
}) {
  return (
    <TableContainer
      component={Paper}
      variant="outlined"
      sx={{ borderRadius: 2 }}
    >
      <Table
        size="small"
        sx={{ minWidth: 980 }}
      >
        <TableHead>
          <TableRow>
            <TableCell>Mes</TableCell>
            <TableCell align="right">Facturado QuickBooks</TableCell>
            {ROLL.map((r) => (
              <TableCell
                key={r.key}
                align="right"
              >
                {r.label}
              </TableCell>
            ))}
            <TableCell align="right">Set-up, otros y notas</TableCell>
            <TableCell align="right">Pendiente al inicio</TableCell>
            <TableCell align="right">Pendiente al cierre</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((r) => {
            const extras = r.billed.setup + r.billed.otros + r.billed.credits;
            const moved = r.closing.total - r.opening.total;
            return (
              <TableRow
                key={r.month}
                hover
                selected={r.month === selected}
                onClick={() => onSelect(r.month)}
                sx={{ cursor: 'pointer' }}
              >
                <TableCell sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
                  {monthLabel(r.month)}
                </TableCell>
                <TableCell align="right">
                  <Typography
                    variant="body2"
                    fontWeight={600}
                  >
                    {money(r.billedTotal)}
                  </Typography>
                  {r.qboDiff == null ? null : Math.abs(r.qboDiff) < 1 ? (
                    <Chip
                      size="small"
                      color="success"
                      variant="outlined"
                      icon={<CheckCircleRoundedIcon />}
                      label="= P&L"
                    />
                  ) : (
                    <Tooltip title={`P&L de QuickBooks: ${money(r.qboIncome)}`}>
                      <Chip
                        size="small"
                        color="warning"
                        variant="outlined"
                        icon={<WarningAmberRoundedIcon />}
                        label={`P&L ${signed(-r.qboDiff)}`}
                      />
                    </Tooltip>
                  )}
                </TableCell>
                {ROLL.map((k) => (
                  <TableCell
                    key={k.key}
                    align="right"
                  >
                    <Pair
                      earned={r.earned[k.key]}
                      billed={r.billed[k.key]}
                    />
                  </TableCell>
                ))}
                <TableCell align="right">
                  <Tooltip
                    title={`Set-up ${money(r.billed.setup)} · otros ${money(
                      r.billed.otros
                    )} · notas de crédito ${money(
                      r.billed.credits
                    )} · de esto, clientes sin tienda ${money(r.unlinked)}`}
                  >
                    <Typography variant="body2">{money(extras)}</Typography>
                  </Tooltip>
                </TableCell>
                <TableCell align="right">{money(r.opening.total)}</TableCell>
                <TableCell align="right">
                  <Typography
                    variant="body2"
                    fontWeight={700}
                  >
                    {money(r.closing.total)}
                  </Typography>
                  <Typography
                    variant="caption"
                    color={
                      moved > TOLERANCE
                        ? 'warning.main'
                        : moved < -TOLERANCE
                          ? 'info.main'
                          : 'text.secondary'
                    }
                  >
                    {signed(moved)} en el mes
                  </Typography>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

function StoresTable({ stores, month }: { stores: QboMonthlyStore[]; month: string }) {
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>('falta');
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return stores.filter(
      (s) =>
        (filter === 'todas' ||
          (filter === 'falta' ? s.closing.total > TOLERANCE : s.closing.total < -TOLERANCE)) &&
        (!needle || s.name.toLowerCase().includes(needle))
    );
  }, [stores, filter, q]);
  const count = (f: Filter) =>
    stores.filter((s) =>
      f === 'falta' ? s.closing.total > TOLERANCE : s.closing.total < -TOLERANCE
    ).length;

  return (
    <Stack spacing={1.5}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1.5}
        alignItems={{ sm: 'center' }}
      >
        <Typography
          variant="h6"
          sx={{ flex: 1 }}
        >
          Por tienda · pendiente al cierre de {monthLabel(month)}
        </Typography>
        <ToggleButtonGroup
          size="small"
          exclusive
          value={filter}
          onChange={(_, v) => v && setFilter(v)}
        >
          <ToggleButton value="falta">Falta facturar ({count('falta')})</ToggleButton>
          <ToggleButton value="sobra">Facturado de más ({count('sobra')})</ToggleButton>
          <ToggleButton value="todas">Todas</ToggleButton>
        </ToggleButtonGroup>
        <TextField
          size="small"
          placeholder="Buscar tienda"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchRoundedIcon fontSize="small" />
              </InputAdornment>
            ),
          }}
        />
      </Stack>
      {list.length === 0 ? (
        <EmptyBlock
          title="Nada en esta lista"
          hint="Prueba otro filtro o mes."
        />
      ) : (
        <TableContainer
          component={Paper}
          variant="outlined"
          sx={{ borderRadius: 2 }}
        >
          <Table
            size="small"
            sx={{ minWidth: 860 }}
          >
            <TableHead>
              <TableRow>
                <TableCell>Tienda</TableCell>
                {ROLL.map((r) => (
                  <TableCell
                    key={r.key}
                    align="right"
                  >
                    {r.label} del mes
                  </TableCell>
                ))}
                <TableCell align="right">Pendiente acumulado</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {list.map((s) => (
                <TableRow
                  key={s.storeId}
                  hover
                  sx={{ cursor: 'pointer' }}
                  onClick={() =>
                    router.push(`/admin/management/stores/edit/${s.storeId}?tag=quickbooks`)
                  }
                >
                  <TableCell>
                    <Typography
                      variant="body2"
                      fontWeight={600}
                    >
                      {s.name}
                    </Typography>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                    >
                      {s.membershipType || 'sin plan'}
                      {s.active ? '' : ' · de baja'}
                    </Typography>
                  </TableCell>
                  {ROLL.map((k) => (
                    <TableCell
                      key={k.key}
                      align="right"
                    >
                      <Pair
                        earned={s.earned[k.key]}
                        billed={s.billed[k.key]}
                      />
                    </TableCell>
                  ))}
                  <TableCell align="right">
                    <Tooltip
                      title={ROLL.map((k) => `${k.label} ${money(s.closing[k.key])}`).join(' · ')}
                    >
                      <Typography
                        variant="body2"
                        fontWeight={700}
                        color={s.closing.total > 0 ? 'warning.main' : 'info.main'}
                      >
                        {signed(s.closing.total)}
                      </Typography>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Stack>
  );
}

export default function MonthlyView() {
  const [from, setFrom] = useState(() => nyMonth(5));
  const [to, setTo] = useState(() => nyMonth(0));
  const [picked, setPicked] = useState<string | null>(null);
  const month = picked && picked >= from && picked <= to ? picked : to;
  const { data, isLoading, isFetching, error } = useQboMonthly(from, to, month);
  const last = data?.months.at(-1);

  return (
    <Stack spacing={2.5}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1.5}
        alignItems={{ sm: 'center' }}
      >
        <Box sx={{ flex: 1 }}>
          <Typography variant="h5">Cuadre mes a mes</Typography>
          <Typography
            variant="body2"
            color="text.secondary"
          >
            Pendiente al cierre = pendiente al inicio + lo que dio el sistema − lo que se facturó en
            QuickBooks.
          </Typography>
        </Box>
        <TextField
          size="small"
          type="month"
          label="Desde"
          value={from}
          onChange={(e) => e.target.value && setFrom(e.target.value)}
          InputLabelProps={{ shrink: true }}
        />
        <TextField
          size="small"
          type="month"
          label="Hasta"
          value={to}
          onChange={(e) => e.target.value && setTo(e.target.value)}
          InputLabelProps={{ shrink: true }}
        />
      </Stack>
      {isFetching ? <LinearProgress /> : null}

      {error ? (
        <Alert severity="error">No se pudo armar el cuadre: {(error as Error).message}</Alert>
      ) : null}
      {isLoading ? (
        <Skeleton
          variant="rounded"
          height={320}
        />
      ) : null}

      {data ? (
        <>
          <Alert
            severity="info"
            variant="outlined"
          >
            <b>Facturado</b> es QuickBooks por fecha de factura, el mismo número de su P&amp;L.{' '}
            <b>Sistema</b> es lo que se dio en el mes: semanas de membresía ×{' '}
            {money(data.rates.semanal)} (mensual {money(data.rates.mensual)}; especial sólo semanas
            con campaña; sin el mes de cortesía), campañas completadas y opt-in enviados × $
            {data.rates.optin}. El arrastre empieza en {monthLabel(data.from)} en cero; el primer
            mes carga lo facturado tarde del mes anterior.
            {data.optinOk ? null : ' El opt-in no se pudo leer: sale en cero.'}
          </Alert>
          {last ? (
            <Stack
              direction={{ xs: 'column', md: 'row' }}
              spacing={1.5}
            >
              {ROLL.map((k) => (
                <Paper
                  key={k.key}
                  variant="outlined"
                  sx={{ p: 2, flex: 1, borderRadius: 2 }}
                >
                  <Typography
                    variant="overline"
                    color="text.secondary"
                  >
                    {k.label} pendiente al cierre
                  </Typography>
                  <Typography
                    variant="h5"
                    color={
                      last.closing[k.key] > TOLERANCE
                        ? 'warning.main'
                        : last.closing[k.key] < -TOLERANCE
                          ? 'info.main'
                          : 'success.main'
                    }
                  >
                    {signed(last.closing[k.key])}
                  </Typography>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                  >
                    {last.closing[k.key] > TOLERANCE
                      ? 'dado y sin facturar'
                      : last.closing[k.key] < -TOLERANCE
                        ? 'facturado de más'
                        : 'al día'}{' '}
                    desde {monthLabel(data.from)}
                  </Typography>
                </Paper>
              ))}
            </Stack>
          ) : null}
          <MonthsTable
            rows={data.months}
            selected={month}
            onSelect={setPicked}
          />
          <StoresTable
            stores={data.stores}
            month={data.month}
          />
        </>
      ) : null}
    </Stack>
  );
}
