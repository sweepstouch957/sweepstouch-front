'use client';

/**
 * Pestaña Resumen: indicadores, top 15, tendencia mensual del top 3, campañas por mes,
 * día de la semana y marcas. Presentacional: recibe el reporte ya cargado.
 */
import type { PromotedProductsReport } from '@/services/promotedProducts.service';
import { Box, Card, CardContent, Grid, Stack, Typography, useTheme } from '@mui/material';
import { BarChart } from '@mui/x-charts/BarChart';
import { LineChart } from '@mui/x-charts/LineChart';
import { memo, useMemo } from 'react';
import { dayShort, monthLabel, num, SERIES, WEEKDAYS } from './constants';

const TOP_BARS = 15;

function Kpi({ label, value, hint }: { label: string; value: string; hint?: string }) {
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
}

export function ChartCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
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
  const theme = useTheme();
  const colors = SERIES[theme.palette.mode === 'dark' ? 'dark' : 'light'];
  const primary = theme.palette.primary.main;
  const top = useMemo(() => report.products.slice(0, TOP_BARS), [report.products]);
  const months = useMemo(() => report.months.map(monthLabel), [report.months]);
  const peak = useMemo(
    () =>
      report.days.reduce(
        (best, d) => (d.campaigns > (best?.campaigns ?? 0) ? d : best),
        report.days[0]
      ),
    [report.days]
  );
  const leader = report.products[0];
  const busiestWeekday = WEEKDAYS[report.weekdays.indexOf(Math.max(...report.weekdays))];

  if (!leader) return null;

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
              bgcolor: (t) => `${t.palette.primary.main}0d`,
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
            value={num(report.campaignsWithProducts)}
            hint={`con productos, de ${num(report.campaigns)}`}
          />
        </Grid>
        <Grid
          item
          xs={6}
          md={2}
        >
          <Kpi
            label="Productos"
            value={num(report.products.length)}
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
            value={num(report.stores.length)}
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
              yAxis={[{ scaleType: 'band', data: top.map((p) => p.name), width: 190 }]}
              xAxis={[{ valueFormatter: (v: number) => num(v) }]}
              series={[
                {
                  data: top.map((p) => p.campaigns),
                  label: 'Campañas',
                  color: primary,
                  valueFormatter: (v) => num(v ?? 0),
                },
              ]}
              borderRadius={4}
              barLabel="value"
              hideLegend
              grid={{ vertical: true }}
              margin={{ left: 8, right: 24 }}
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
                xAxis={[{ scaleType: 'point', data: months }]}
                yAxis={[{ valueFormatter: (v: number) => num(v) }]}
                series={report.trend.map((t, i) => ({
                  data: t.counts,
                  label: t.name,
                  color: colors[i],
                  showMark: true,
                  valueFormatter: (v) => num(v ?? 0),
                }))}
                grid={{ horizontal: true }}
                sx={{ '& .MuiLineElement-root': { strokeWidth: 2 } }}
              />
            </ChartCard>
            <ChartCard
              title="Campañas con productos por mes"
              subtitle="Cuántas campañas promocionaron productos"
            >
              <BarChart
                height={180}
                xAxis={[{ scaleType: 'band', data: months }]}
                yAxis={[{ valueFormatter: (v: number) => num(v) }]}
                series={[
                  {
                    data: report.campaignsByMonth,
                    label: 'Campañas',
                    color: colors[0],
                    valueFormatter: (v) => num(v ?? 0),
                  },
                ]}
                borderRadius={4}
                hideLegend
                grid={{ horizontal: true }}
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
              xAxis={[{ scaleType: 'band', data: WEEKDAYS }]}
              yAxis={[{ valueFormatter: (v: number) => num(v) }]}
              series={[
                {
                  data: report.weekdays,
                  label: 'Campañas',
                  color: colors[0],
                  valueFormatter: (v) => num(v ?? 0),
                },
              ]}
              borderRadius={4}
              barLabel="value"
              hideLegend
              grid={{ horizontal: true }}
            />
          </ChartCard>
        </Grid>
        <Grid
          item
          xs={12}
          md={7}
        >
          <ChartCard
            title={`Top ${report.brands.length} marcas`}
            subtitle="Campañas en que apareció la marca"
          >
            <BarChart
              layout="horizontal"
              height={report.brands.length * 22 + 40}
              yAxis={[{ scaleType: 'band', data: report.brands.map((b) => b.name), width: 130 }]}
              xAxis={[{ valueFormatter: (v: number) => num(v) }]}
              series={[
                {
                  data: report.brands.map((b) => b.campaigns),
                  label: 'Campañas',
                  color: primary,
                  valueFormatter: (v) => num(v ?? 0),
                },
              ]}
              borderRadius={4}
              barLabel="value"
              hideLegend
              grid={{ vertical: true }}
              margin={{ left: 8, right: 24 }}
            />
          </ChartCard>
        </Grid>
      </Grid>
    </Stack>
  );
}

export default memo(PromotedProductsCharts);
