'use client';

import { Box, Skeleton, Typography, useTheme } from '@mui/material';
import { LineChart } from '@mui/x-charts/LineChart';
import { Fold } from '../rewards/form-kit';
import { TREND_DAYS } from './use-welcome-coupon';

const HEIGHT = 160;

interface Props {
  trend: Array<{ date: string; count: number }>;
  loading: boolean;
  failed: boolean;
  /** Sin cupón guardado todavía no hay nada que medir. */
  hasCoupon: boolean;
}

/** Cupones entregados por día. Va plegado: el resumen de arriba ya da los totales. */
export default function CouponTrend({ trend, loading, failed, hasCoupon }: Props) {
  const theme = useTheme();

  const emptyText = failed
    ? 'No se pudo cargar el detalle por día.'
    : hasCoupon
      ? `Sin cupones entregados en los últimos ${TREND_DAYS} días.`
      : 'Guarda el cupón para empezar a medir.';

  return (
    <Fold
      card
      title="Cupones por día"
      hint={`Cuántos cupones se entregaron cada día, en los últimos ${TREND_DAYS} días.`}
    >
      <Box sx={{ px: 2.25, pb: 2, minHeight: HEIGHT }}>
        {loading ? (
          <Skeleton
            variant="rounded"
            height={HEIGHT}
          />
        ) : trend.length > 0 ? (
          <LineChart
            xAxis={[
              {
                scaleType: 'point',
                data: trend.map((d) => `${d.date.slice(8, 10)}/${d.date.slice(5, 7)}`),
              },
            ]}
            series={[
              {
                data: trend.map((d) => d.count),
                area: true,
                color: theme.palette.primary.main,
                showMark: false,
              },
            ]}
            height={HEIGHT}
            margin={{ left: 20, right: 10, top: 10, bottom: 20 }}
          />
        ) : (
          <Typography sx={{ py: 3, fontSize: 13, color: 'text.secondary', textAlign: 'center' }}>
            {emptyText}
          </Typography>
        )}
      </Box>
    </Fold>
  );
}
