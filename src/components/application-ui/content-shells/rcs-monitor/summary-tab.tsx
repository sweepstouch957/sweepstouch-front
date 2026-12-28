'use client';

import {
  EmptyBlock,
  Field,
  FieldGrid,
  Segmented,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { AnalyticsFilters, AnalyticsOverview } from '@/services/analytics.service';
import { alpha, Box, Typography, useTheme } from '@mui/material';
import { LineChart } from 'src/components/base/lazy-charts';
import { formatNumber, formatPeriodLabel } from './format';
import { scansByWeekday } from './insights';
import { cardBodySx, ErrorBlock, LoadingBlock, MonitorCard, rowMetaSx } from './monitor-ui';
import { GROUP_OPTIONS, type GroupBy } from './period';
import { useDailyActivity, useTimeline, type MonitorStore } from './use-analytics';

type Props = {
  store: MonitorStore;
  filters: AnalyticsFilters;
  dates: AnalyticsFilters;
  overview?: AnalyticsOverview;
  groupBy: GroupBy;
  onGroupByChange: (next: GroupBy) => void;
};

/** Resumen: cómo se movió el período, qué días pesan más y el resto de los números. */
export default function SummaryTab({
  store,
  filters,
  dates,
  overview,
  groupBy,
  onGroupByChange,
}: Props) {
  return (
    <>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 2fr) minmax(0, 1fr)' },
          gap: 2,
          alignItems: 'start',
        }}
      >
        <TimelineCard
          filters={filters}
          groupBy={groupBy}
          onGroupByChange={onGroupByChange}
        />
        <WeekdayCard
          store={store}
          dates={dates}
        />
      </Box>
      <MoreNumbersCard overview={overview} />
    </>
  );
}

function TimelineCard({
  filters,
  groupBy,
  onGroupByChange,
}: Pick<Props, 'filters' | 'groupBy' | 'onGroupByChange'>) {
  const theme = useTheme();
  const timeline = useTimeline(filters);
  const points = timeline.data?.scans ?? [];

  return (
    <MonitorCard
      title="Actividad en el tiempo"
      hint="Códigos escaneados en la tienda, clientes distintos y compras que confirmó la cajera."
      action={
        <Segmented
          value={groupBy}
          onChange={onGroupByChange}
          options={GROUP_OPTIONS}
          ariaLabel="Agrupar la actividad"
        />
      }
    >
      {timeline.isLoading ? (
        <LoadingBlock height={260} />
      ) : timeline.isError ? (
        <ErrorBlock />
      ) : points.length === 0 ? (
        <EmptyBlock
          title="Todavía no hay actividad"
          hint="Cuando los clientes muestren el código de una campaña en la tienda, aquí se ve el movimiento."
        />
      ) : (
        <Box sx={{ px: 0.5, pb: 1 }}>
          <LineChart
            height={260}
            xAxis={[
              {
                data: points.map((p) => p.date),
                scaleType: 'point',
                valueFormatter: (date: string) => formatPeriodLabel(date),
                tickLabelStyle: { fontSize: 10 },
              },
            ]}
            yAxis={[{ tickMinStep: 1, width: 40, tickLabelStyle: { fontSize: 10 } }]}
            series={[
              {
                data: points.map((p) => p.scans),
                label: 'Códigos escaneados',
                color: theme.palette.primary.main,
                area: true,
                showMark: false,
              },
              {
                data: points.map((p) => p.customers),
                label: 'Clientes',
                color: alpha(theme.palette.text.primary, 0.4),
                showMark: false,
              },
              {
                data: points.map((p) => p.confirmed),
                label: 'Compras confirmadas',
                color: theme.palette.success.main,
                showMark: false,
              },
            ]}
            margin={{ top: 12, right: 16, bottom: 4, left: 4 }}
            slotProps={{ legend: { sx: { fontSize: 12, textTransform: 'none', letterSpacing: 0 } } }}
            sx={{ '& .MuiAreaElement-root': { fillOpacity: 0.12 } }}
          />
        </Box>
      )}
    </MonitorCard>
  );
}

const WEEKDAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

function WeekdayCard({ store, dates }: Pick<Props, 'store' | 'dates'>) {
  const activity = useDailyActivity(store, dates);
  const totals = scansByWeekday(activity.data?.scans);
  const max = Math.max(...totals, 1);

  return (
    <MonitorCard
      title="Días con más movimiento"
      hint="Códigos escaneados según el día de la semana. Más rosado, más movimiento."
    >
      {activity.isLoading ? (
        <LoadingBlock height={96} />
      ) : max <= 1 ? (
        <EmptyBlock
          title="Todavía no hay datos"
          hint="Hace falta más actividad para saber qué días son los fuertes."
        />
      ) : (
        <Box
          sx={{ ...cardBodySx, display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 0.75 }}
        >
          {WEEKDAYS.map((day, i) => {
            const strength = totals[i] / max;
            return (
              <Box
                key={day}
                sx={{ textAlign: 'center', minWidth: 0 }}
              >
                <Box
                  sx={{
                    height: 56,
                    mb: 0.5,
                    display: 'grid',
                    placeItems: 'center',
                    borderRadius: '10px',
                    bgcolor: (t) => alpha(t.palette.primary.main, 0.08 + strength * 0.82),
                  }}
                >
                  <Typography
                    sx={{
                      fontSize: 10.5,
                      fontWeight: 700,
                      letterSpacing: '-0.02em',
                      fontVariantNumeric: 'tabular-nums',
                      color: strength > 0.5 ? 'primary.contrastText' : 'text.primary',
                    }}
                  >
                    {formatNumber(totals[i])}
                  </Typography>
                </Box>
                <Typography sx={rowMetaSx}>{day}</Typography>
              </Box>
            );
          })}
        </Box>
      )}
    </MonitorCard>
  );
}

/** Lo que no entra en la fila de arriba pero a veces hace falta consultar. */
function MoreNumbersCard({ overview }: { overview?: AnalyticsOverview }) {
  if (!overview) return null;
  const { kpis, shoppingLists, messaging } = overview;

  return (
    <MonitorCard
      title="Más números del período"
      hint="Detalle de los mensajes que salieron y de las listas de compra que armaron los clientes."
    >
      <FieldGrid min={150}>
        <Field
          label="Mensajes entregados"
          value={formatNumber(messaging.delivered)}
        />
        <Field
          label="Mensajes que fallaron"
          value={formatNumber(messaging.errors)}
        />
        <Field
          label="Mensajes con imagen"
          value={formatNumber(messaging.mms)}
        />
        <Field
          label="Mensajes de sólo texto"
          value={formatNumber(messaging.sms)}
        />
        <Field
          label="Listas de compra"
          value={formatNumber(shoppingLists.total)}
        />
        <Field
          label="Listas validadas en tienda"
          value={formatNumber(shoppingLists.validated)}
        />
        <Field
          label="Clientes con lista"
          value={formatNumber(shoppingLists.uniqueCustomers)}
        />
        <Field
          label="Productos en listas"
          value={formatNumber(shoppingLists.totalItems)}
        />
        <Field
          label="Productos comprados"
          value={formatNumber(kpis.totalProductsPurchased)}
        />
      </FieldGrid>
    </MonitorCard>
  );
}
