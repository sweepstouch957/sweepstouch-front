'use client';

/**
 * Pantalla 2 — Supermercados: ingreso real por tienda (facturas a tiendas), mensajes, contactos
 * y estado (activa / en riesgo), con las 10 principales. Presentacional.
 */
import type { CeoEnvelope, CeoStoreRow, CeoStores } from '@/services/ceo.service';
import { downloadCsv } from '@/utils/downloadCsv';
import DownloadRoundedIcon from '@mui/icons-material/DownloadRounded';
import {
  Button,
  Chip,
  Grid,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TableSortLabel,
  TextField,
  Typography,
  useTheme,
} from '@mui/material';
import { BarChart } from '@mui/x-charts/BarChart';
import { memo, useDeferredValue, useMemo, useState } from 'react';
import { Panel, StatCard } from './ceo-ui';
import { delta, monthLong, num, pct, PLAN_LABEL, usd, usd0 } from './constants';

type SortKey = 'total' | 'campaign' | 'membership' | 'messages' | 'contacts' | 'change';
const SORTS: Record<SortKey, (r: CeoStoreRow) => number> = {
  total: (r) => r.revenue.total,
  campaign: (r) => r.revenue.campaign,
  membership: (r) => r.revenue.membership,
  messages: (r) => r.messages,
  contacts: (r) => r.contacts,
  change: (r) => r.change ?? 0,
};
const COLUMNS: { key: SortKey; label: string }[] = [
  { key: 'total', label: 'Ingreso total' },
  { key: 'campaign', label: 'Campañas' },
  { key: 'membership', label: 'Membresía' },
  { key: 'messages', label: 'Mensajes' },
  { key: 'contacts', label: 'Contactos' },
  { key: 'change', label: 'Envíos vs 3 meses' },
];
const formatAxisUsd = (v: number) => usd0(v);
const formatUsd = (v: number | null) => usd(v ?? 0);
const USD_AXIS = [{ valueFormatter: formatAxisUsd }];
const GRID = { vertical: true };
const MARGIN = { left: 8, right: 24 };

const StoreRow = memo(function StoreRow({
  row,
  withCost,
}: {
  row: CeoStoreRow;
  withCost: boolean;
}) {
  const {
    name,
    plan,
    revenue,
    messages,
    contacts,
    change,
    atRisk,
    active,
    isNew,
    unlinked,
    infobipCost,
    messagingMargin,
  } = row;
  return (
    <TableRow hover>
      <TableCell>
        <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{name}</Typography>
        <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>
          {unlinked ? 'Cliente de QuickBooks' : PLAN_LABEL[plan] || plan || 'Sin plan'}
        </Typography>
      </TableCell>
      <TableCell>
        <Stack
          direction="row"
          gap={0.5}
          flexWrap="wrap"
        >
          {unlinked ? (
            <Chip
              size="small"
              color="warning"
              variant="outlined"
              label="Sin tienda vinculada"
            />
          ) : atRisk ? (
            <Chip
              size="small"
              color="error"
              label="En riesgo"
            />
          ) : active ? (
            <Chip
              size="small"
              color="success"
              variant="outlined"
              label="Activa"
            />
          ) : (
            <Chip
              size="small"
              variant="outlined"
              label="Sin envíos"
            />
          )}
          {isNew && (
            <Chip
              size="small"
              color="primary"
              variant="outlined"
              label="Nueva"
            />
          )}
        </Stack>
      </TableCell>
      <TableCell
        align="right"
        sx={{ fontWeight: 700 }}
      >
        {usd(revenue.total)}
      </TableCell>
      <TableCell align="right">{usd(revenue.campaign)}</TableCell>
      <TableCell align="right">{usd(revenue.membership)}</TableCell>
      <TableCell align="right">{usd(revenue.optin + revenue.newAccount + revenue.other)}</TableCell>
      <TableCell align="right">{num(messages)}</TableCell>
      <TableCell align="right">{num(contacts)}</TableCell>
      <TableCell align="right">{delta(change) ?? '—'}</TableCell>
      {withCost && <TableCell align="right">{usd(infobipCost)}</TableCell>}
      {withCost && (
        <TableCell
          align="right"
          sx={{ fontWeight: 700, color: (messagingMargin ?? 0) < 0 ? 'error.main' : undefined }}
        >
          {usd(messagingMargin)}
        </TableCell>
      )}
    </TableRow>
  );
});

function StoresScreen({ envelope }: { envelope: CeoEnvelope<CeoStores> }) {
  const { data, asOf, source } = envelope;
  const { rows, totals, month } = data;
  // El costo por tienda sale del uso real de Infobip por número remitente: sólo si ya llegó.
  const withCost = !!totals.infobip;
  const theme = useTheme();
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<SortKey>('total');
  const [asc, setAsc] = useState(false);
  const [page, setPage] = useState(0);
  const [perPage, setPerPage] = useState(25);
  const needle = useDeferredValue(q.trim().toLowerCase());

  const top = useMemo(() => rows.slice(0, 10), [rows]); // vienen ordenadas por ingreso
  const topAxis = useMemo(
    () => [{ scaleType: 'band' as const, data: top.map((r) => r.name.slice(0, 34)), width: 230 }],
    [top]
  );
  const topSeries = useMemo(
    () => [
      {
        data: top.map((r) => r.revenue.total),
        label: 'Ingreso',
        color: theme.palette.primary.main,
        valueFormatter: formatUsd,
      },
    ],
    [top, theme.palette.primary.main]
  );

  const sorted = useMemo(() => {
    const filtered = needle ? rows.filter((r) => r.name.toLowerCase().includes(needle)) : rows;
    const by = SORTS[sort];
    return [...filtered].sort((a, b) => (asc ? by(a) - by(b) : by(b) - by(a)));
  }, [rows, needle, sort, asc]);
  const safePage = Math.min(page, Math.max(0, Math.ceil(sorted.length / perPage) - 1));
  const visible = sorted.slice(safePage * perPage, safePage * perPage + perPage);

  const sortBy = (key: SortKey) => {
    setAsc(sort === key ? !asc : false);
    setSort(key);
  };
  const header = (key: SortKey) => (
    <TableSortLabel
      active={sort === key}
      direction={asc ? 'asc' : 'desc'}
      onClick={() => sortBy(key)}
    >
      {COLUMNS.find((c) => c.key === key)!.label}
    </TableSortLabel>
  );
  const exportCsv = () =>
    downloadCsv(
      `supermercados_${month}.csv`,
      [
        'Tienda',
        'Plan',
        'Estado',
        'Nueva',
        'Ingreso total',
        'Campañas',
        'Membresía',
        'Opt-ins',
        'Cuentas nuevas y equipos',
        'Otros',
        'Mensajes',
        'Campañas enviadas',
        'Contactos',
        'Envíos vs promedio 3 meses',
        'Costo Infobip',
        'Margen mensajería',
      ],
      sorted.map((r) => [
        r.name,
        r.plan,
        r.unlinked
          ? 'Sin tienda vinculada'
          : r.atRisk
            ? 'En riesgo'
            : r.active
              ? 'Activa'
              : 'Sin envíos',
        r.isNew ? 'sí' : 'no',
        r.revenue.total,
        r.revenue.campaign,
        r.revenue.membership,
        r.revenue.optin,
        r.revenue.newAccount,
        r.revenue.other,
        r.messages,
        r.campaigns,
        r.contacts,
        r.change,
        r.infobipCost,
        r.messagingMargin,
      ])
    );

  return (
    <Stack gap={2}>
      <Grid
        container
        spacing={2}
      >
        <Grid
          item
          xs={12}
          sm={6}
          lg={3}
        >
          <StatCard
            label="Ingreso total"
            value={usd(totals.revenue.total)}
            hint={`Campañas ${usd0(totals.revenue.campaign)} · membresía ${usd0(
              totals.revenue.membership
            )}`}
            source="Facturas a tiendas (QuickBooks)"
            asOf={asOf}
          />
        </Grid>
        <Grid
          item
          xs={6}
          sm={3}
          lg={3}
        >
          <StatCard
            label="Tiendas activas"
            value={num(totals.activeStores)}
            hint="Con al menos un envío en el mes"
            source="Campañas"
            asOf={asOf}
          />
        </Grid>
        <Grid
          item
          xs={6}
          sm={3}
          lg={3}
        >
          <StatCard
            label="En riesgo"
            value={num(totals.atRisk)}
            hint="Envíos caen más de 30%"
            source="Cálculo"
            asOf={asOf}
          />
        </Grid>
        <Grid
          item
          xs={12}
          sm={6}
          lg={3}
        >
          <StatCard
            label="Concentración"
            value={pct(totals.concentrationTop10)}
            hint="del ingreso viene de las 10 principales"
            source="Cálculo"
            asOf={asOf}
          />
        </Grid>
      </Grid>

      <Panel
        title="Las 10 tiendas principales"
        subtitle={`Ingreso facturado en ${monthLong(month)}`}
        source={source}
        asOf={asOf}
      >
        <BarChart
          layout="horizontal"
          height={top.length * 30 + 40}
          yAxis={topAxis}
          xAxis={USD_AXIS}
          series={topSeries}
          borderRadius={4}
          hideLegend
          skipAnimation
          grid={GRID}
          margin={MARGIN}
        />
      </Panel>

      <Panel
        title={`Supermercados · ${monthLong(month)}`}
        subtitle={`${num(rows.length - (totals.unlinked?.customers ?? 0))} tiendas con movimiento · ${num(
          totals.newStores
        )} nuevas${
          totals.unlinked?.customers
            ? ` · ${num(totals.unlinked.customers)} clientes de QuickBooks sin tienda vinculada (${usd(
                totals.unlinked.revenue
              )})`
            : ''
        }`}
        action={
          <Stack
            direction="row"
            gap={1}
            alignItems="center"
          >
            <TextField
              size="small"
              label="Buscar tienda"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(0);
              }}
              sx={{ width: { xs: 180, sm: 260 } }}
            />
            <Button
              size="small"
              startIcon={<DownloadRoundedIcon />}
              onClick={exportCsv}
            >
              CSV
            </Button>
          </Stack>
        }
        source={source}
        asOf={asOf}
      >
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Tienda</TableCell>
                <TableCell>Estado</TableCell>
                <TableCell align="right">{header('total')}</TableCell>
                <TableCell align="right">{header('campaign')}</TableCell>
                <TableCell align="right">{header('membership')}</TableCell>
                <TableCell align="right">Opt-ins, altas y otros</TableCell>
                <TableCell align="right">{header('messages')}</TableCell>
                <TableCell align="right">{header('contacts')}</TableCell>
                <TableCell align="right">{header('change')}</TableCell>
                {withCost && <TableCell align="right">Costo Infobip</TableCell>}
                {withCost && <TableCell align="right">Margen mensajería</TableCell>}
              </TableRow>
            </TableHead>
            <TableBody>
              {visible.map((r) => (
                <StoreRow
                  key={r.id}
                  row={r}
                  withCost={withCost}
                />
              ))}
              {!visible.length && (
                <TableRow>
                  <TableCell
                    colSpan={withCost ? 11 : 9}
                    align="center"
                    sx={{ py: 5, color: 'text.secondary' }}
                  >
                    Sin tiendas para este filtro.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
        <TablePagination
          component="div"
          count={sorted.length}
          page={safePage}
          onPageChange={(_, p) => setPage(p)}
          rowsPerPage={perPage}
          onRowsPerPageChange={(e) => {
            setPerPage(Number(e.target.value));
            setPage(0);
          }}
          rowsPerPageOptions={[25, 50, 100]}
          labelRowsPerPage="Filas"
        />
      </Panel>
    </Stack>
  );
}

export default memo(StoresScreen);
