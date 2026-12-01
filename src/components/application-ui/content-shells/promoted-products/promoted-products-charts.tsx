'use client';

/**
 * Resumen visual del reporte: indicadores, top 15, tendencia mensual del top 3 y campañas por mes.
 * Presentacional: recibe el reporte ya cargado.
 *
 * Colores de la tendencia: los 3 primeros slots categóricos (azul, naranja, aqua), validados
 * para daltonismo en claro y oscuro. En claro naranja y aqua tienen poco contraste con el fondo:
 * por eso van con leyenda, puntos y la tabla de abajo como respaldo.
 */
import type { PromotedProductsReport } from '@/services/promotedProducts.service';
import { Box, Card, CardContent, Grid, Stack, Typography, useTheme } from '@mui/material';
import { BarChart } from '@mui/x-charts/BarChart';
import { LineChart } from '@mui/x-charts/LineChart';
import { memo, useMemo } from 'react';

const TOP_BARS = 15;
const SERIES = {
  light: ['#257de0', '#f47230', '#00b894'],
  dark: ['#338ced', '#e76624', '#00a888'],
};

const num = (n: number) => Number(n || 0).toLocaleString('es');
const monthLabel = (m: string) =>
  new Date(`${m}-15T12:00:00Z`).toLocaleDateString('es', { month: 'short', year: '2-digit' });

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
          sx={{ letterSpacing: 1 }}
        >
          {label}
        </Typography>
        <Typography
          variant="h4"
          fontWeight={800}
          sx={{ lineHeight: 1.2, wordBreak: 'break-word' }}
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

function ChartCard({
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
  const top = useMemo(() => report.products.slice(0, TOP_BARS), [report.products]);
  const months = useMemo(() => report.months.map(monthLabel), [report.months]);
  const leader = report.products[0];

  if (!report.products.length) return null;

  return (
    <Stack
      gap={2}
      sx={{ mb: 2 }}
    >
      <Grid
        container
        spacing={2}
      >
        <Grid
          item
          xs={6}
          md={3}
        >
          <Kpi
            label="Campañas con productos"
            value={num(report.campaignsWithProducts)}
            hint={`de ${num(report.campaigns)} con arte`}
          />
        </Grid>
        <Grid
          item
          xs={6}
          md={3}
        >
          <Kpi
            label="Productos distintos"
            value={num(report.products.length)}
          />
        </Grid>
        <Grid
          item
          xs={12}
          md={6}
        >
          <Kpi
            label="El más promocionado"
            value={leader.name}
            hint={`${num(leader.campaigns)} campañas · ${num(leader.stores)} tiendas · ${num(
              leader.sent
            )} mensajes`}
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
                  color: theme.palette.primary.main,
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
                sx={{
                  '& .MuiLineElement-root': { strokeWidth: 2 },
                  '& .MuiMarkElement-root': { strokeWidth: 2, scale: '1.1' },
                }}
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
    </Stack>
  );
}

export default memo(PromotedProductsCharts);
