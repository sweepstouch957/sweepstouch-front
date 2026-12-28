'use client';

import { alpha, Box, Card, CardContent, Divider, Grid, Skeleton, Stack, Typography, useTheme } from '@mui/material';
import { BarChart } from '@mui/x-charts/BarChart';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { useAudienceWindows } from '@/hooks/fetching/cashiers/useCashiers';
import { tint, type SemanticRole } from '@/theme/semantic';
import { formatRangeLabel, formatYmd } from '@/utils/ymd-range';

type Props = {
  storeId: string;
  /** Rango elegido en el panel, días locales 'YYYY-MM-DD'. */
  startDate: string;
  endDate: string;
  /** Audiencia total de la tienda; sin dato se muestra «—». */
  customerCount?: number | null;
};

function Kpi({ label, value, role }: { label: string; value: string; role: SemanticRole }) {
  return (
    <Card
      sx={(theme) => ({
        borderLeft: `5px solid ${theme.palette[role].main}`,
        bgcolor: tint(theme, role),
        boxShadow: 'none',
      })}
    >
      <CardContent sx={{ py: 1.25 }}>
        <Typography variant="caption"
sx={{ color: `${role}.main`, fontWeight: 800 }}>
          {label}
        </Typography>
        <Typography variant="h5"
fontWeight={900}
sx={{ color: `${role}.main` }}>
          {value}
        </Typography>
      </CardContent>
    </Card>
  );
}

/** Crecimiento de audiencia de la tienda en el rango del panel: registros por día y números nuevos. */
export default function AudienceWeekSummary({ storeId, startDate, endDate, customerCount }: Props) {
  const theme = useTheme();
  const { data, isFetching, isError, dataUpdatedAt } = useAudienceWindows(storeId, startDate, endDate);

  const byDay = Array.isArray(data?.byDay) ? data.byDay : [];
  const dayLabels = byDay.map((d) => formatYmd(d.date, 'dd MMM'));
  const dayTotals = byDay.map((d) => Number(d.total ?? 0));
  const newInRange = data?.audience?.newInRange ?? 0;

  return (
    <Card sx={{ mb: 2, overflow: 'hidden', border: `1px solid ${alpha(theme.palette.divider, 0.5)}` }}>
      <Box
        sx={{
          px: 2,
          py: 1.5,
          display: 'flex',
          alignItems: 'baseline',
          flexWrap: 'wrap',
          gap: 1,
          borderBottom: `1px solid ${alpha(theme.palette.divider, 0.7)}`,
          bgcolor: tint(theme, 'primary', 0.06),
        }}
      >
        <Typography variant="subtitle1"
fontWeight={800}>
          Participaciones por día
        </Typography>
        <Typography variant="caption"
color="text.secondary">
          {formatRangeLabel({ start: startDate, end: endDate })}
        </Typography>
      </Box>

      <CardContent sx={{ pt: 1.5, px: 2 }}>
        <Grid container
spacing={2}
alignItems="stretch">
          <Grid item
xs={12}
md={8}>
            <Box
              sx={{
                width: '100%',
                height: 300,
                p: 1.25,
                borderRadius: 2,
                border: `1px solid ${alpha(theme.palette.divider, 0.6)}`,
              }}
            >
              {isFetching ? (
                <Skeleton variant="rectangular"
height="100%"
sx={{ borderRadius: 2 }} />
              ) : isError ? (
                <Stack height="100%"
alignItems="center"
justifyContent="center">
                  <Typography variant="body2"
fontWeight={700}
color="error">
                    No se pudieron cargar los datos de este rango.
                  </Typography>
                </Stack>
              ) : (
                <BarChart
                  xAxis={[{ scaleType: 'band', data: dayLabels, tickLabelStyle: { fontWeight: 600 } }]}
                  series={[{ data: dayTotals, label: 'Participaciones', color: theme.palette.primary.main }]}
                  height={276}
                  hideLegend
                  margin={{ left: 8, right: 8, top: 10, bottom: 16 }}
                  sx={{
                    '.MuiBarElement-root': { rx: 10, ry: 10, fill: "url('#audienceGradient')" },
                    '.MuiChartsAxis-left': { display: 'none' },
                  }}
                >
                  <defs>
                    <linearGradient id="audienceGradient"
gradientTransform="rotate(90)">
                      <stop offset="0%"
stopColor={alpha(theme.palette.primary.light, 0.95)} />
                      <stop offset="100%"
stopColor={alpha(theme.palette.primary.dark, 0.95)} />
                    </linearGradient>
                  </defs>
                </BarChart>
              )}
            </Box>
          </Grid>

          <Grid item
xs={12}
md={4}>
            <Stack gap={1.25}
height="100%"
justifyContent="center">
              <Kpi
                label="AUDIENCIA TOTAL DE LA TIENDA"
                value={typeof customerCount === 'number' ? customerCount.toLocaleString('es') : '—'}
                role="info"
              />
              <Kpi
                label="NÚMEROS NUEVOS EN EL PERÍODO"
                value={isFetching ? '…' : isError ? '—' : newInRange.toLocaleString('es')}
                role="secondary"
              />
            </Stack>
          </Grid>
        </Grid>

        <Divider sx={{ my: 1.25 }} />

        <Stack direction="row"
alignItems="center"
justifyContent="space-between"
flexWrap="wrap"
gap={1}>
          <Typography variant="caption"
color="text.secondary">
            Las barras son las participaciones de cada día; «números nuevos» son los teléfonos que se sumaron
            a la audiencia en el período. No hay datos anteriores al 3 de noviembre de 2025.
          </Typography>
          {dataUpdatedAt > 0 && (
            <Typography variant="caption"
color="text.secondary">
              Última actualización: {format(dataUpdatedAt, 'dd MMM yyyy, HH:mm', { locale: es })}
            </Typography>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}
