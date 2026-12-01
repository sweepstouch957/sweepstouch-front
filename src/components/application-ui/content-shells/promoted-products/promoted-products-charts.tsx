'use client';

/**
 * Pestaña Resumen: indicadores, top 15, tendencia mensual del top 3, campañas por mes,
 * día de la semana y marcas. Presentacional: recibe el resumen ya cargado.
 * Las series y ejes se memorizan: las gráficas sólo se vuelven a dibujar si cambian los datos.
 */
import type { PromotedProductsReport } from '@/services/promotedProducts.service';
import { Box, Card, CardContent, Grid, Stack, Typography, useTheme } from '@mui/material';
import { BarChart } from '@mui/x-charts/BarChart';
import { LineChart } from '@mui/x-charts/LineChart';
import { memo, useMemo, type ReactNode } from 'react';
import { dayShort, monthLabel, num, SERIES, WEEKDAYS } from './constants';

const TOP_BARS = 15;
const formatAxis = (v: number) => num(v);
const formatValue = (v: number | null) => num(v ?? 0);
const VALUE_AXIS = [{ valueFormatter: formatAxis }];
const WEEKDAY_AXIS = [{ scaleType: 'band' as const, data: WEEKDAYS }];
const GRID_VERTICAL = { vertical: true };
const GRID_HORIZONTAL = { horizontal: true };
const BAR_MARGIN = { left: 8, right: 24 };
const LINE_SX = { '& .MuiLineElement-root': { strokeWidth: 2 } };

const Kpi = memo(function Kpi({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <Card
      variant="outlined"
      sx={{ borderRadius: 3, height: '100%' }}
    >
      <CardContent>
        <Typography
          variant="overline"
          color="text.secondary"
          sx={{ letterSpacing: 1, lineHeight: 1.6 }}
        >
          {label}
        </Typography>
        <Typography
          variant="h4"
          fontWeight={800}
          sx={{ lineHeight: 1.2 }}
        >
          {value}
        </Typography>
        {hint && (
          <Typography
            variant="caption"
            color="text.secondary"
          >
            {hint}
          </Typography>
        )}
      </CardContent>
    </Card>
  );
});

function ChartCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <Card
      variant="outlined"
      sx={{ borderRadius: 3, height: '100%' }}
    >
      <CardContent>
        <Typography
          variant="subtitle1"
          fontWeight={700}
        >
          {title}
        </Typography>
        <Typography
          variant="caption"
          color="text.secondary"
        >
          {subtitle}
        </Typography>
        <Box sx={{ mt: 1 }}>{children}</Box>
      </CardContent>
    </Card>
  );
}

function PromotedProductsCharts({ report }: { report: PromotedProductsReport }) {
  const {
    products,
    distinctProducts,
    campaigns,
    campaignsWithProducts,
    months,
    campaignsByMonth,
    trend,
    days,
    weekdays,
    brands,
    stores,
  } = report;
  const theme = useTheme();
  const primary = theme.palette.primary.main;
  const colors = SERIES[theme.palette.mode === 'dark' ? 'dark' : 'light'];
  const [leader] = products;

  const top = useMemo(() => products.slice(0, TOP_BARS), [products]);
  const topAxis = useMemo(
    () => [{ scaleType: 'band' as const, data: top.map((p) => p.name), width: 190 }],
    [top]
  );
  const topSeries = useMemo(
    () => [
      {
        data: top.map((p) => p.campaigns),
        label: 'Campañas',
        color: primary,
        valueFormatter: formatValue,
      },
    ],
    [top, primary]
  );

  const monthAxisPoint = useMemo(
    () => [{ scaleType: 'point' as const, data: months.map(monthLabel) }],
    [months]
  );
  const monthAxisBand = useMemo(
    () => [{ scaleType: 'band' as const, data: months.map(monthLabel) }],
    [months]
  );
  const trendSeries = useMemo(
    () =>
      trend.map(({ counts, name }, i) => ({
        data: counts,
        label: name,
        color: colors[i],
        showMark: true,
        valueFormatter: formatValue,
      })),
    [trend, colors]
  );
  const monthSeries = useMemo(
    () => [
      { data: campaignsByMonth, label: 'Campañas', color: colors[0], valueFormatter: formatValue },
    ],
    [campaignsByMonth, colors]
  );

  const weekdaySeries = useMemo(
    () => [{ data: weekdays, label: 'Campañas', color: colors[0], valueFormatter: formatValue }],
    [weekdays, colors]
  );
  const busiestWeekday = useMemo(
    () => WEEKDAYS[weekdays.indexOf(Math.max(...weekdays))],
    [weekdays]
  );

  const brandAxis = useMemo(
    () => [{ scaleType: 'band' as const, data: brands.map((b) => b.name), width: 130 }],
    [brands]
  );
  const brandSeries = useMemo(
    () => [
      {
        data: brands.map((b) => b.campaigns),
        label: 'Campañas',
        color: primary,
        valueFormatter: formatValue,
      },
    ],
    [brands, primary]
  );

  const peak = useMemo(
    () => days.reduce((best, d) => (d.campaigns > best.campaigns ? d : best), days[0]),
    [days]
  );

  if (!leader) {
    return (
      <Typography sx={{ py: 8, textAlign: 'center', color: 'text.secondary' }}>
        No hay campañas con productos en este período.
      </Typography>
    );
  }

  return (
    <Stack gap={2}>
      <Grid
        container
        spacing={2}
      >
        <Grid
          item
          xs={12}
          md={4}
        >
          <Card
            variant="outlined"
            sx={{
              borderRadius: 3,
              height: '100%',
              borderColor: 'primary.main',
              bgcolor: `${primary}0d`,
            }}
          >
            <CardContent>
              <Typography
                variant="overline"
                color="text.secondary"
                sx={{ letterSpacing: 1, lineHeight: 1.6 }}
              >
                El más promocionado
              </Typography>
              <Typography
                variant="h4"
                fontWeight={800}
                sx={{ lineHeight: 1.2, wordBreak: 'break-word' }}
              >
                {leader.name}
              </Typography>
              <Typography
                variant="caption"
                color="text.secondary"
              >
                {num(leader.campaigns)} campañas · {num(leader.stores)} tiendas · {num(leader.sent)}{' '}
                mensajes
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid
          item
          xs={6}
          md={2}
        >
          <Kpi
            label="Campañas"
            value={num(campaignsWithProducts)}
            hint={`con productos, de ${num(campaigns)}`}
          />
        </Grid>
        <Grid
          item
          xs={6}
          md={2}
        >
          <Kpi
            label="Productos"
            value={num(distinctProducts)}
            hint="distintos"
          />
        </Grid>
        <Grid
          item
          xs={6}
          md={2}
        >
          <Kpi
            label="Tiendas"
            value={num(stores.length)}
            hint="promocionaron productos"
          />
        </Grid>
        <Grid
          item
          xs={6}
          md={2}
        >
          <Kpi
            label="Día pico"
            value={peak ? dayShort(peak.date) : '—'}
            hint={peak ? `${num(peak.campaigns)} campañas` : undefined}
          />
        </Grid>
      </Grid>

      <Grid
        container
        spacing={2}
      >
        <Grid
          item
          xs={12}
          lg={7}
        >
          <ChartCard
            title={`Top ${top.length} productos`}
            subtitle="Campañas en que salió cada producto"
          >
            <BarChart
              layout="horizontal"
              height={top.length * 30 + 40}
              yAxis={topAxis}
              xAxis={VALUE_AXIS}
              series={topSeries}
              borderRadius={4}
              barLabel="value"
              hideLegend
              skipAnimation
              grid={GRID_VERTICAL}
              margin={BAR_MARGIN}
            />
          </ChartCard>
        </Grid>
        <Grid
          item
          xs={12}
          lg={5}
        >
          <Stack
            gap={2}
            sx={{ height: '100%' }}
          >
            <ChartCard
              title="Tendencia del top 3"
              subtitle="Campañas por mes en que salió cada uno"
            >
              <LineChart
                height={240}
                xAxis={monthAxisPoint}
                yAxis={VALUE_AXIS}
                series={trendSeries}
                grid={GRID_HORIZONTAL}
                skipAnimation
                sx={LINE_SX}
              />
            </ChartCard>
            <ChartCard
              title="Campañas con productos por mes"
              subtitle="Cuántas campañas promocionaron productos"
            >
              <BarChart
                height={180}
                xAxis={monthAxisBand}
                yAxis={VALUE_AXIS}
                series={monthSeries}
                borderRadius={4}
                hideLegend
                skipAnimation
                grid={GRID_HORIZONTAL}
              />
            </ChartCard>
          </Stack>
        </Grid>
      </Grid>

      <Grid
        container
        spacing={2}
      >
        <Grid
          item
          xs={12}
          md={5}
        >
          <ChartCard
            title="Día de la semana"
            subtitle={`Cuándo salen las campañas con productos · el fuerte es ${busiestWeekday}`}
          >
            <BarChart
              height={260}
              xAxis={WEEKDAY_AXIS}
              yAxis={VALUE_AXIS}
              series={weekdaySeries}
              borderRadius={4}
              barLabel="value"
              hideLegend
              skipAnimation
              grid={GRID_HORIZONTAL}
            />
          </ChartCard>
        </Grid>
        <Grid
          item
          xs={12}
          md={7}
        >
          <ChartCard
            title={`Top ${brands.length} marcas`}
            subtitle="Campañas en que apareció la marca"
          >
            <BarChart
              layout="horizontal"
              height={brands.length * 22 + 40}
              yAxis={brandAxis}
              xAxis={VALUE_AXIS}
              series={brandSeries}
              borderRadius={4}
              barLabel="value"
              hideLegend
              skipAnimation
              grid={GRID_VERTICAL}
              margin={BAR_MARGIN}
            />
          </ChartCard>
        </Grid>
      </Grid>
    </Stack>
  );
}

export default memo(PromotedProductsCharts);
