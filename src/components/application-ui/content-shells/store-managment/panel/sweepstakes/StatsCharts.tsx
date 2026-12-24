'use client';

import { Box, Card, CardContent, Grid, Skeleton, Stack, Typography, useTheme } from '@mui/material';
import { BarChart } from '@mui/x-charts/BarChart';
import { LineChart } from '@mui/x-charts/LineChart';
import { PieChart } from '@mui/x-charts/PieChart';
import { methodColors, methodLabel, type DailyPoint, type MethodCount } from './constants';

interface Props {
  daily: DailyPoint[];
  byMethod: MethodCount[];
  loadingDaily: boolean;
  loadingMetrics: boolean;
}

const EmptyChart = ({ height, children }: { height: number; children: string }) => (
  <Box display="flex"
alignItems="center"
justifyContent="center"
height={height}>
    <Typography color="text.secondary">{children}</Typography>
  </Box>
);

export default function StatsCharts({ daily, byMethod, loadingDaily, loadingMetrics }: Props) {
  const theme = useTheme();
  const colors = methodColors(theme);
  const totalMethods = byMethod.reduce((sum, m) => sum + m.count, 0);
  // El pie de MUI X no acepta valores en 0.
  const pieData = byMethod
    .filter((m) => m.count > 0)
    .map((m) => ({
      id: m.method,
      label: methodLabel(m.method),
      value: m.count,
      color: colors[m.method] ?? theme.palette.primary.main,
    }));
  const showNewUsers = daily.some((d) => d.newUsers !== null);

  return (
    <>
      <Grid container
spacing={3}
mb={3}>
        <Grid item
xs={12}
md={8}>
          <Card variant="outlined"
sx={{ borderRadius: 3, height: '100%' }}>
            <CardContent>
              <Typography variant="subtitle1"
fontWeight={700}
mb={2}>
                Tendencia diaria
              </Typography>
              {loadingDaily ? (
                <Skeleton variant="rectangular"
height={220}
sx={{ borderRadius: 2 }} />
              ) : daily.length === 0 ? (
                <EmptyChart height={220}>Sin datos en este período</EmptyChart>
              ) : (
                <LineChart
                  xAxis={[{ data: daily.map((d) => d.label), scaleType: 'band' }]}
                  series={[
                    {
                      data: daily.map((d) => d.total),
                      label: 'Total',
                      color: theme.palette.primary.main,
                      area: true,
                      showMark: false,
                    },
                    ...(showNewUsers
                      ? [
                          {
                            data: daily.map((d) => d.newUsers ?? 0),
                            label: 'Nuevos',
                            color: theme.palette.success.main,
                            showMark: false,
                          },
                        ]
                      : []),
                  ]}
                  height={220}
                  sx={{ '& .MuiLineElement-root': { strokeWidth: 2.5 } }}
                />
              )}
            </CardContent>
          </Card>
        </Grid>

        <Grid item
xs={12}
md={4}>
          <Card variant="outlined"
sx={{ borderRadius: 3, height: '100%' }}>
            <CardContent>
              <Typography variant="subtitle1"
fontWeight={700}
mb={2}>
                Distribución por método
              </Typography>
              {loadingMetrics ? (
                <Skeleton variant="circular"
width={200}
height={200}
sx={{ mx: 'auto' }} />
              ) : pieData.length === 0 ? (
                <EmptyChart height={200}>Sin datos</EmptyChart>
              ) : (
                <>
                  <PieChart
                    series={[
                      {
                        data: pieData,
                        innerRadius: 50,
                        paddingAngle: 3,
                        cornerRadius: 4,
                        highlightScope: { fade: 'global', highlight: 'item' },
                      },
                    ]}
                    height={180}
                    hideLegend
                  />
                  <Stack spacing={0.75}
mt={1}>
                    {byMethod.map((m) => (
                      <Stack key={m.method}
direction="row"
alignItems="center"
justifyContent="space-between">
                        <Stack direction="row"
alignItems="center"
spacing={0.75}>
                          <Box
                            sx={{
                              width: 10,
                              height: 10,
                              borderRadius: '50%',
                              bgcolor: colors[m.method] ?? theme.palette.text.disabled,
                            }}
                          />
                          <Typography variant="body2"
color="text.secondary"
sx={{ fontSize: 12 }}>
                            {methodLabel(m.method)}
                          </Typography>
                        </Stack>
                        <Typography variant="body2"
fontWeight={700}
sx={{ fontSize: 12 }}>
                          {m.count} ({totalMethods ? ((m.count / totalMethods) * 100).toFixed(0) : 0}%)
                        </Typography>
                      </Stack>
                    ))}
                  </Stack>
                </>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {byMethod.length > 0 && (
        <Card variant="outlined"
sx={{ borderRadius: 3, mb: 3 }}>
          <CardContent>
            <Typography variant="subtitle1"
fontWeight={700}
mb={2}>
              Participantes por método de registro
            </Typography>
            {loadingMetrics ? (
              <Skeleton variant="rectangular"
height={160}
sx={{ borderRadius: 2 }} />
            ) : (
              <BarChart
                xAxis={[{ data: byMethod.map((m) => methodLabel(m.method)), scaleType: 'band' }]}
                series={[
                  {
                    data: byMethod.map((m) => m.count),
                    label: 'Participantes',
                    color: theme.palette.primary.main,
                  },
                ]}
                height={160}
              />
            )}
          </CardContent>
        </Card>
      )}
    </>
  );
}
