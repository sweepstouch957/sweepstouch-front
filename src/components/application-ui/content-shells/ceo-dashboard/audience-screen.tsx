'use client';

/**
 * Pantalla 4 — Audiencia: contactos totales y activos, altas y bajas por mes, y contactos por
 * plan y por tienda. Presentacional.
 */
import type { CeoAudience, CeoEnvelope } from '@/services/ceo.service';
import { downloadCsv } from '@/utils/downloadCsv';
import DownloadRoundedIcon from '@mui/icons-material/DownloadRounded';
import {
  Button,
  Grid,
  MenuItem,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
  useTheme,
} from '@mui/material';
import { BarChart } from '@mui/x-charts/BarChart';
import { LineChart } from '@mui/x-charts/LineChart';
import { memo, useMemo, useState } from 'react';
import { Panel, PendingNote, StatCard } from './ceo-ui';
import { CHANNEL_COLOR, monthShort, num, pct, PLAN_LABEL } from './constants';

const formatAxis = (v: number) => num(v);
const formatValue = (v: number | null) => num(v ?? 0);
const VALUE_AXIS = [{ valueFormatter: formatAxis, width: 70 }];
const GRID = { horizontal: true };
const LINE_SX = { '& .MuiLineElement-root': { strokeWidth: 2 } };
const TOP_STORES = 25;

function AudienceScreen({ envelope }: { envelope: CeoEnvelope<CeoAudience> }) {
  const { data, asOf, source } = envelope;
  const { total, active, activeShare, senderStores, series, byPlan, stores } = data;
  const theme = useTheme();
  const mode = theme.palette.mode === 'dark' ? 'dark' : 'light';
  // Altas y bajas son dos series (identidad): azul y naranja de la paleta categórica.
  const [signupColor, churnColor] = [CHANNEL_COLOR[mode].MMS, CHANNEL_COLOR[mode].SMS];
  const [plan, setPlan] = useState('all');

  const monthAxis = useMemo(
    () => [{ scaleType: 'point' as const, data: series.map((s) => monthShort(s.month)) }],
    [series]
  );
  const monthBand = useMemo(
    () => [{ scaleType: 'band' as const, data: series.map((s) => monthShort(s.month)) }],
    [series]
  );
  const totalSeries = useMemo(
    () => [
      {
        data: series.map((s) => s.total),
        label: 'Contactos totales',
        color: theme.palette.primary.main,
        showMark: true,
        valueFormatter: formatValue,
      },
    ],
    [series, theme.palette.primary.main]
  );
  const flowSeries = useMemo(
    () => [
      {
        data: series.map((s) => s.signups),
        label: 'Altas',
        color: signupColor,
        valueFormatter: formatValue,
      },
      {
        data: series.map((s) => s.deactivated),
        label: 'Bajas',
        color: churnColor,
        valueFormatter: formatValue,
      },
    ],
    [series, signupColor, churnColor]
  );
  const visibleStores = useMemo(
    () => (plan === 'all' ? stores : stores.filter((s) => s.plan === plan)).slice(0, TOP_STORES),
    [stores, plan]
  );
  const last = series[series.length - 1];

  const exportCsv = () =>
    downloadCsv(
      `audiencia_${data.year}.csv`,
      ['Mes', 'Contactos totales', 'Aproximado', 'Activos', 'Altas', 'Bajas', 'Tasa de baja'],
      series.map((s) => [
        s.month,
        s.total,
        s.approximate ? 'sí' : 'no',
        s.active,
        s.signups,
        s.deactivated,
        s.churnRate,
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
            label="Contactos totales"
            value={num(total)}
            hint="Con opt-in vigente hoy"
            source={source}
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
            label="Contactos activos"
            value={num(active)}
            hint={`${pct(activeShare)} del total · de ${num(senderStores)} tiendas que enviaron`}
            source={source}
            asOf={asOf}
          />
        </Grid>
        <Grid
          item
          xs={6}
          sm={6}
          lg={3}
        >
          <StatCard
            label={`Altas · ${monthShort(last.month)}`}
            value={num(last.signups)}
            hint="Contactos nuevos en el mes"
            source={source}
            asOf={asOf}
          />
        </Grid>
        <Grid
          item
          xs={6}
          sm={6}
          lg={3}
        >
          <StatCard
            label={`Bajas · ${monthShort(last.month)}`}
            value={num(last.deactivated)}
            hint={`Tasa de baja ${pct(last.churnRate, 2)}`}
            source={source}
            asOf={asOf}
          />
        </Grid>
      </Grid>

      <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
        <b>Activo</b> = contacto vigente de una tienda que mandó campaña en las últimas 4 semanas
        (definición a confirmar). <b>Baja</b> = contacto que quedó inactivo en el mes: opt-out,
        número inválido o depurado.
      </Typography>

      <Grid
        container
        spacing={2}
      >
        <Grid
          item
          xs={12}
          lg={6}
        >
          <Panel
            title="Contactos totales en el tiempo"
            subtitle="Los meses pasados se reconstruyen con las altas y bajas de cada mes (aproximado)"
            action={
              <Button
                size="small"
                startIcon={<DownloadRoundedIcon />}
                onClick={exportCsv}
              >
                CSV
              </Button>
            }
            source={source}
            asOf={asOf}
          >
            <LineChart
              height={280}
              xAxis={monthAxis}
              yAxis={VALUE_AXIS}
              series={totalSeries}
              grid={GRID}
              hideLegend
              skipAnimation
              sx={LINE_SX}
            />
          </Panel>
        </Grid>
        <Grid
          item
          xs={12}
          lg={6}
        >
          <Panel
            title="Altas y bajas por mes"
            subtitle="Contactos nuevos y contactos que quedaron inactivos"
            source={source}
            asOf={asOf}
          >
            <BarChart
              height={280}
              xAxis={monthBand}
              yAxis={VALUE_AXIS}
              series={flowSeries}
              borderRadius={4}
              grid={GRID}
              skipAnimation
            />
          </Panel>
        </Grid>
      </Grid>

      <Grid
        container
        spacing={2}
      >
        <Grid
          item
          xs={12}
          lg={4}
        >
          <Panel
            title="Contactos por plan"
            subtitle="Un contacto en varias tiendas cuenta en cada una"
            source="Tiendas activas"
            asOf={asOf}
          >
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Plan</TableCell>
                    <TableCell align="right">Tiendas</TableCell>
                    <TableCell align="right">Contactos</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {byPlan.map((p) => (
                    <TableRow key={p.plan}>
                      <TableCell sx={{ fontWeight: 600 }}>{PLAN_LABEL[p.plan] || p.plan}</TableCell>
                      <TableCell align="right">{num(p.stores)}</TableCell>
                      <TableCell
                        align="right"
                        sx={{ fontWeight: 700 }}
                      >
                        {num(p.contacts)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
            <Stack
              gap={1}
              sx={{ mt: 2 }}
            >
              <PendingNote>
                la plataforma no tiene los grupos de precio Premium / Enterprise / Business /
                Standard: se muestra el plan de la tienda.
              </PendingNote>
              <PendingNote>
                no hay una meta de crecimiento de audiencia cargada: falta definirla para medir el
                avance.
              </PendingNote>
            </Stack>
          </Panel>
        </Grid>
        <Grid
          item
          xs={12}
          lg={8}
        >
          <Panel
            title={`Contactos por supermercado · top ${TOP_STORES}`}
            action={
              <TextField
                select
                size="small"
                label="Plan"
                value={plan}
                onChange={(e) => setPlan(e.target.value)}
                sx={{ minWidth: 140 }}
              >
                <MenuItem value="all">Todos</MenuItem>
                {byPlan.map((p) => (
                  <MenuItem
                    key={p.plan}
                    value={p.plan}
                  >
                    {PLAN_LABEL[p.plan] || p.plan}
                  </MenuItem>
                ))}
              </TextField>
            }
            source="Tiendas activas"
            asOf={asOf}
          >
            <TableContainer sx={{ maxHeight: 420 }}>
              <Table
                size="small"
                stickyHeader
              >
                <TableHead>
                  <TableRow>
                    <TableCell width={48}>#</TableCell>
                    <TableCell>Tienda</TableCell>
                    <TableCell>Plan</TableCell>
                    <TableCell align="right">Contactos</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {visibleStores.map((s, i) => (
                    <TableRow
                      key={s.id}
                      hover
                    >
                      <TableCell sx={{ color: 'text.secondary' }}>{i + 1}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{s.name}</TableCell>
                      <TableCell>{PLAN_LABEL[s.plan] || s.plan}</TableCell>
                      <TableCell
                        align="right"
                        sx={{ fontWeight: 700 }}
                      >
                        {num(s.contacts)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Panel>
        </Grid>
      </Grid>
    </Stack>
  );
}

export default memo(AudienceScreen);
