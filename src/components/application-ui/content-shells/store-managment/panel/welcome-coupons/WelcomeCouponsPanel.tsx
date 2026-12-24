'use client';

import { welcomeCouponClient } from '@/services/sweepstakes.service';
import { uploadCampaignImage } from '@/services/upload.service';
import { tint, tintBorder } from '@/theme/semantic';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import ReplayIcon from '@mui/icons-material/Replay';
import SendIcon from '@mui/icons-material/Send';
import {
  Alert,
  alpha,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Fade,
  Paper,
  Skeleton,
  Stack,
  Switch,
  Typography,
  useTheme,
  type Theme,
} from '@mui/material';
import { LineChart } from '@mui/x-charts/LineChart';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { endOfDay, startOfDay, subDays } from 'date-fns';
import { useMemo, useState, type ReactNode } from 'react';
import CountUp from 'react-countup';
import toast from 'react-hot-toast';
import WelcomeCouponForm from './WelcomeCouponForm';
import type { WelcomeCouponFormValues } from './constants';

const TREND_DAYS = 30;

const compactCardSx = (theme: Theme) => ({
  borderRadius: 3,
  border: `1px solid ${theme.palette.divider}`,
  background:
    theme.palette.mode === 'dark' ? alpha(theme.palette.background.default, 0.5) : theme.palette.background.paper,
  transition: 'all 0.2s ease-in-out',
  '&:hover': {
    borderColor: tintBorder(theme, 'primary', 0.3),
    backgroundColor: tint(theme, 'primary', 0.04),
  },
});

const isNotFound = (e: unknown) => (e as any)?.response?.status === 404;

interface CompactMetricProps {
  title: string;
  value: number;
  icon: ReactNode;
  color: string;
  loading?: boolean;
}

const CompactMetric = ({ title, value, icon, color, loading }: CompactMetricProps) => (
  <Paper
    elevation={0}
    sx={{ flex: 1, p: 2, border: `1px solid ${alpha(color, 0.2)}`, borderRadius: 2, bgcolor: alpha(color, 0.02) }}
  >
    <Stack direction="row"
spacing={1.5}
alignItems="center">
      <Box sx={{ p: 1, borderRadius: 1.5, bgcolor: alpha(color, 0.1), color, display: 'flex' }}>{icon}</Box>
      <Box>
        <Typography
          variant="caption"
          fontWeight={800}
          color="text.secondary"
          sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}
        >
          {title}
        </Typography>
        <Typography variant="h5"
fontWeight={900}
sx={{ lineHeight: 1 }}>
          {loading ? <Skeleton width={48} /> : <CountUp end={value} />}
        </Typography>
      </Box>
    </Stack>
  </Paper>
);

const WelcomeCouponsPanel = ({ storeId }: { storeId: string }) => {
  const theme = useTheme();
  const accent = theme.palette.primary.main;
  const accentGradient = `linear-gradient(135deg, ${theme.palette.primary.dark} 0%, ${theme.palette.primary.light} 100%)`;
  const queryClient = useQueryClient();
  const configKey = ['welcome-coupon-config', storeId];

  /** El formulario avisa si tiene cambios sin guardar (para no activar algo distinto a lo que se ve). */
  const [formDirty, setFormDirty] = useState(false);

  const configQuery = useQuery({
    queryKey: configKey,
    queryFn: () => welcomeCouponClient.getConfig(storeId),
    // 404 = la tienda aún no tiene cupón: no es un fallo, no se reintenta.
    retry: (n, e) => !isNotFound(e) && n < 2,
  });
  // Tras un 404 no hay cupón aunque quede uno viejo en la cache de la query.
  const config = configQuery.isError ? undefined : configQuery.data?.config;
  // Fallo real de carga: guardar con el formulario vacío pisaría el cupón que ya existe.
  const loadFailed = configQuery.isError && !isNotFound(configQuery.error);
  const active = config?.active ?? false;

  // La tendencia se pide acotada: sin rango el backend devolvía todo el historial y el
  // eje (día del mes) repetía etiquetas en cuanto había más de un mes de datos.
  const trendRange = useMemo(() => {
    const now = new Date();
    return {
      startDate: startOfDay(subDays(now, TREND_DAYS - 1)).toISOString(),
      endDate: endOfDay(now).toISOString(),
    };
  }, []);

  const metricsQuery = useQuery({
    queryKey: ['welcome-coupon-metrics', storeId, trendRange.startDate],
    queryFn: () => welcomeCouponClient.getMetrics(storeId, trendRange),
    // Sin cupón guardado el backend contesta 404: no hay nada que medir todavía.
    enabled: !!config,
    retry: 2,
  });
  const metrics = metricsQuery.data?.metrics;
  const trend = metrics?.dailyTrend ?? [];

  const save = useMutation({
    mutationFn: async (values: WelcomeCouponFormValues) => {
      const welcomeImageUrl = values.image.file
        ? (await uploadCampaignImage(values.image.file)).url
        : values.image.url;
      const res = await welcomeCouponClient.upsertConfig({
        storeId,
        active,
        welcomeMessage: values.welcomeMessage,
        welcomeImageUrl,
        title: values.title,
        discountPercentage: values.discountPercentage,
        validFrom: values.validFrom,
        validUntil: values.validUntil,
        minPurchaseAmount: values.minPurchaseAmount,
        terms: values.terms,
      });
      return res.config;
    },
    onSuccess: () => {
      toast.success('Cupón guardado.');
      return queryClient.invalidateQueries({ queryKey: configKey });
    },
    onError: (e: any) => toast.error(e?.response?.data?.error || 'No se pudo guardar el cupón.'),
  });

  const toggle = useMutation({
    mutationFn: () => welcomeCouponClient.toggleActive(storeId),
    onSuccess: (data) => {
      toast.success(data.active ? 'Cupón activado' : 'Cupón pausado');
      return queryClient.invalidateQueries({ queryKey: configKey });
    },
    // Sin cupón guardado el interruptor fallaba en silencio.
    onError: (e: any) =>
      toast.error(
        isNotFound(e) ? 'Primero guarda el cupón; después lo puedes activar.' : 'No se pudo cambiar el estado.'
      ),
  });

  const handleToggle = () => {
    // Se activaría lo último guardado, no lo que hay en pantalla.
    if (!active && formDirty) {
      toast.error('Guarda los cambios antes de activar el cupón.');
      return;
    }
    toggle.mutate();
  };

  if (configQuery.isLoading) {
    return (
      <Box display="flex"
justifyContent="center"
alignItems="center"
height="40vh">
        <CircularProgress size={32}
thickness={5} />
      </Box>
    );
  }

  const trendCard = (
    <Card elevation={0}
sx={compactCardSx(theme)}>
      <CardContent sx={{ p: '20px !important' }}>
        <Typography variant="caption"
fontWeight={800}
color="text.secondary">
          CUPONES POR DÍA · ÚLTIMOS {TREND_DAYS} DÍAS
        </Typography>
        <Box height={140}
mt={1}>
          {metricsQuery.isLoading ? (
            <Skeleton variant="rounded"
height={140} />
          ) : trend.length > 0 ? (
            <LineChart
              xAxis={[{ scaleType: 'point', data: trend.map((d) => `${d.date.slice(8, 10)}/${d.date.slice(5, 7)}`) }]}
              series={[{ data: trend.map((d) => d.count), area: true, color: accent, showMark: false }]}
              height={140}
              margin={{ left: 20, right: 10, top: 10, bottom: 20 }}
            />
          ) : (
            <Box display="flex"
height="100%"
alignItems="center"
justifyContent="center"
textAlign="center">
              <Typography variant="body2"
color="text.secondary">
                {metricsQuery.isError
                  ? 'No se pudo cargar la tendencia.'
                  : config
                    ? `Sin cupones emitidos en los últimos ${TREND_DAYS} días.`
                    : 'Guarda el cupón para empezar a medir.'}
              </Typography>
            </Box>
          )}
        </Box>
      </CardContent>
    </Card>
  );

  return (
    <Box p={{ xs: 2, md: 3 }}>
      <Fade in
timeout={400}>
        <Box>
          <Paper
            elevation={0}
            sx={{ border: `1px solid ${theme.palette.divider}`, p: 2, mb: 3, borderRadius: 2.5, bgcolor: 'background.paper' }}
          >
            <Stack direction="row"
justifyContent="space-between"
alignItems="center">
              <Box>
                <Stack direction="row"
alignItems="center"
spacing={1}>
                  <Typography
                    variant="h6"
                    fontWeight={800}
                    sx={{ background: accentGradient, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}
                  >
                    Cupones de bienvenida
                  </Typography>
                  {active && (
                    <Chip
                      label="ACTIVO"
                      size="small"
                      variant="outlined"
                      color="success"
                      sx={{ height: 18, fontSize: 10, fontWeight: 900 }}
                    />
                  )}
                </Stack>
                <Typography variant="caption"
color="text.secondary">
                  Entrega beneficios automáticos por suscripción.
                </Typography>
              </Box>
              <Stack direction="row"
alignItems="center"
spacing={1}>
                <Typography variant="caption"
fontWeight={700}
color={active ? 'success.main' : 'text.secondary'}>
                  {active ? 'Activo' : 'Pausado'}
                </Typography>
                <Switch
                  size="small"
                  checked={active}
                  onChange={handleToggle}
                  disabled={toggle.isPending || loadFailed}
                  inputProps={{ 'aria-label': 'Activar o pausar el cupón de bienvenida' }}
                />
              </Stack>
            </Stack>
          </Paper>

          {loadFailed && (
            <Alert severity="error"
sx={{ mb: 2 }}
action={<Button onClick={() => configQuery.refetch()}>Reintentar</Button>}>
              No se pudo cargar el cupón de esta tienda. No se puede guardar hasta que cargue.
            </Alert>
          )}

          {metricsQuery.isError && (
            <Alert
              severity="warning"
              sx={{ mb: 2 }}
              action={<Button onClick={() => metricsQuery.refetch()}>Reintentar</Button>}
            >
              No se pudieron cargar las métricas del cupón: los totales de abajo no son reales.
            </Alert>
          )}

          <Stack spacing={0.75}
mb={2.5}>
            <Stack direction={{ xs: 'column', sm: 'row' }}
spacing={2}>
              <CompactMetric
                title="MMS enviados"
                value={metrics?.totalWelcomeSent || 0}
                icon={<SendIcon sx={{ fontSize: 18 }} />}
                color={accent}
                loading={metricsQuery.isLoading}
              />
              <CompactMetric
                title="Clientes nuevos"
                value={metrics?.totalNewCustomers || 0}
                icon={<PersonAddIcon sx={{ fontSize: 18 }} />}
                color={theme.palette.success.main}
                loading={metricsQuery.isLoading}
              />
              <CompactMetric
                title="Ya existentes"
                value={metrics?.totalExisting || 0}
                icon={<ReplayIcon sx={{ fontSize: 18 }} />}
                color={theme.palette.info.main}
                loading={metricsQuery.isLoading}
              />
            </Stack>
            <Typography variant="body2"
color="text.secondary"
sx={{ fontSize: 12 }}>
              Totales desde que se creó el cupón.
            </Typography>
          </Stack>

          <WelcomeCouponForm
            config={config}
            onSubmit={save.mutateAsync}
            saving={save.isPending}
            disabled={loadFailed}
            onDirtyChange={setFormDirty}
            cardSx={compactCardSx(theme)}
            accentGradient={accentGradient}
            aside={trendCard}
          />
        </Box>
      </Fade>
    </Box>
  );
};

export default WelcomeCouponsPanel;
