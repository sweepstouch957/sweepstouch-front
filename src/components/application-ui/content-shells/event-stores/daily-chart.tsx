'use client';

import { Fold } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import {
  EmptyBlock,
  PanelCard,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { EventStoreDailyPoint } from '@/services/sweepstakes.service';
import { alpha, Box, Skeleton, useTheme } from '@mui/material';
import { BarChart } from 'src/components/base/lazy-charts';

const HEIGHT = 180;

/** dd/MM sin año: 30 etiquetas con año no entran y nadie las lee. */
const dayLabel = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

/** Registros por día del período elegido. Se puede plegar para llegar antes a la lista. */
export default function DailyChart({
  daily = [],
  loading,
  period,
}: {
  daily?: EventStoreDailyPoint[];
  loading: boolean;
  /** "Últimos 30 días". */
  period: string;
}) {
  const theme = useTheme();
  const total = daily.reduce((sum, day) => sum + day.total, 0);

  return (
    <PanelCard aria-label="Registros por día">
      <Fold
        title="Registros por día"
        hint={loading ? period : `${period}: ${total.toLocaleString('es-US')} participantes`}
        defaultOpen
      >
        <Box sx={{ px: 1, pb: 1.5 }}>
          {loading ? (
            <Skeleton
              variant="rounded"
              height={HEIGHT}
            />
          ) : total === 0 ? (
            <EmptyBlock
              title="Nadie se registró en estos días"
              hint="Elige un período más largo para ver los registros anteriores."
            />
          ) : (
            <BarChart
              height={HEIGHT}
              borderRadius={4}
              xAxis={[
                {
                  data: daily.map((day) => dayLabel(day.date)),
                  scaleType: 'band',
                  tickLabelStyle: { fontSize: 10 },
                },
              ]}
              yAxis={[{ tickMinStep: 1, width: 40, tickLabelStyle: { fontSize: 10 } }]}
              series={[
                {
                  data: daily.map((day) => day.nuevos),
                  label: 'Clientes nuevos',
                  color: theme.palette.primary.main,
                  stack: 'total',
                },
                {
                  data: daily.map((day) => day.existentes),
                  label: 'Ya eran clientes',
                  color: alpha(theme.palette.primary.main, 0.35),
                  stack: 'total',
                },
              ]}
              margin={{ top: 8, right: 12, bottom: 0, left: 0 }}
              slotProps={{ legend: { position: { vertical: 'top', horizontal: 'end' } } }}
            />
          )}
        </Box>
      </Fold>
    </PanelCard>
  );
}
