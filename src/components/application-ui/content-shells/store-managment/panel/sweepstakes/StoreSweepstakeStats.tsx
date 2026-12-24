'use client';

import GroupRounded from '@mui/icons-material/GroupRounded';
import PersonAddRounded from '@mui/icons-material/PersonAddRounded';
import PersonRounded from '@mui/icons-material/PersonRounded';
import TrendingUpRounded from '@mui/icons-material/TrendingUpRounded';
import {
  Alert,
  alpha,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Grid,
  Skeleton,
  Stack,
  Typography,
  useTheme,
} from '@mui/material';
import type { ReactNode } from 'react';
import RecentParticipationsTable from './RecentParticipationsTable';
import StatsCharts from './StatsCharts';
import StatsFilterBar from './StatsFilterBar';
import { useStoreSweepstakeStats } from './use-store-sweepstake-stats';

function StatCard({
  label,
  value,
  sub,
  icon,
  color,
  loading,
}: {
  label: string;
  value: number;
  sub?: string;
  icon: ReactNode;
  color: string;
  loading?: boolean;
}) {
  return (
    <Card
      variant="outlined"
      sx={{
        borderLeft: `4px solid ${color}`,
        height: '100%',
        transition: 'border-color 0.2s, background-color 0.2s',
        '&:hover': { borderColor: color, bgcolor: alpha(color, 0.04) },
      }}
    >
      <CardContent sx={{ py: 2, px: 2.5 }}>
        <Stack direction="row"
alignItems="flex-start"
justifyContent="space-between"
mb={1}>
          <Typography
            variant="caption"
            color="text.secondary"
            fontWeight={600}
            textTransform="uppercase"
            letterSpacing={0.5}
          >
            {label}
          </Typography>
          <Avatar sx={{ width: 32, height: 32, bgcolor: alpha(color, 0.12), color }}>{icon}</Avatar>
        </Stack>
        <Typography variant="h4"
fontWeight={800}
color="text.primary">
          {loading ? <Skeleton width={60} /> : value.toLocaleString('es')}
        </Typography>
        {sub && (
          <Typography variant="caption"
color="text.secondary"
display="block"
mt={0.25}>
            {loading ? <Skeleton width={80} /> : sub}
          </Typography>
        )}
      </CardContent>
    </Card>
  );
}

const share = (part: number, total: number) =>
  total ? `${((part / total) * 100).toFixed(0)}% del total` : undefined;

interface Props {
  storeId: string;
  /** Con sorteo: sólo ese. Sin sorteo: todos los de la tienda. */
  sweepstakeId?: string;
}

export default function StoreSweepstakeStats({ storeId, sweepstakeId }: Props) {
  const theme = useTheme();
  const stats = useStoreSweepstakeStats(storeId, sweepstakeId);

  return (
    <Box>
      <StatsFilterBar
        scopeLabel={sweepstakeId ? 'Sólo el sorteo activo' : 'Todos los sorteos de la tienda'}
        dateRange={stats.dateRange}
        onDateRangeChange={stats.setDateRange}
        method={stats.method}
        onMethodChange={stats.setMethod}
        onExport={stats.exportCsv}
        exporting={stats.exporting}
      />

      {stats.metricsError && (
        <Alert
          severity="error"
          sx={{ mb: 3 }}
          action={
            <Button color="inherit"
size="small"
onClick={() => stats.retryMetrics()}>
              Reintentar
            </Button>
          }
        >
          No se pudieron cargar las métricas. Los números de abajo no son reales hasta que carguen.
        </Alert>
      )}

      <Grid container
spacing={2}
mb={3}>
        <Grid item
xs={6}
md={3}>
          <StatCard
            label="Total participantes"
            value={stats.total}
            icon={<GroupRounded fontSize="small" />}
            color={theme.palette.primary.main}
            loading={stats.loadingMetrics}
            sub="En el período seleccionado"
          />
        </Grid>
        <Grid item
xs={6}
md={3}>
          <StatCard
            label="Usuarios nuevos"
            value={stats.newUsers}
            icon={<PersonAddRounded fontSize="small" />}
            color={theme.palette.success.main}
            loading={stats.loadingMetrics}
            sub={share(stats.newUsers, stats.total)}
          />
        </Grid>
        <Grid item
xs={6}
md={3}>
          <StatCard
            label="Usuarios existentes"
            value={stats.existingUsers}
            icon={<PersonRounded fontSize="small" />}
            color={theme.palette.warning.main}
            loading={stats.loadingMetrics}
            sub={share(stats.existingUsers, stats.total)}
          />
        </Grid>
        <Grid item
xs={6}
md={3}>
          <StatCard
            label="Métodos utilizados"
            value={stats.byMethod.length}
            icon={<TrendingUpRounded fontSize="small" />}
            color={theme.palette.primary.dark}
            loading={stats.loadingMetrics}
            sub="Canales de registro"
          />
        </Grid>
      </Grid>

      <StatsCharts
        daily={stats.daily}
        byMethod={stats.byMethod}
        loadingDaily={stats.loadingDaily}
        loadingMetrics={stats.loadingMetrics}
      />

      <RecentParticipationsTable rows={stats.recent}
total={stats.total}
loading={stats.loadingMetrics} />
    </Box>
  );
}
