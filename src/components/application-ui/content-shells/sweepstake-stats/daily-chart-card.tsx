'use client';

import {
  EmptyBlock,
  PanelCard,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import {
  CardHead,
  Fold,
} from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import { num } from '@/components/application-ui/content-shells/store-managment/panel/sweepstakes/constants';
import { alpha, Box, Skeleton, useTheme, type Theme } from '@mui/material';
import { BarChart } from 'src/components/base/lazy-charts';
import { dayLabel } from './constants';
import { DataList, type Column } from './data-list';

/** Registros de un día. */
export type DayPoint = { date: string; newUsers: number; existing: number };

/** El rosa es siempre «cliente nuevo», lo que se quiere ver; el gris claro, el resto. */
export const seriesColors = (theme: Theme) => ({
  newUsers: theme.palette.primary.main,
  existing: alpha(theme.palette.text.primary, theme.palette.mode === 'dark' ? 0.4 : 0.2),
});

const COLUMNS: Column<DayPoint>[] = [
  { label: 'Día', render: (d) => dayLabel(d.date) },
  { label: 'Clientes nuevos', numeric: true, render: (d) => num(d.newUsers) },
  { label: 'Ya eran clientes', numeric: true, render: (d) => num(d.existing) },
  { label: 'Total', numeric: true, render: (d) => num(d.newUsers + d.existing) },
];

function Chart({ points }: { points: DayPoint[] }) {
  const theme = useTheme();
  const colors = seriesColors(theme);
  const text = { fill: `${theme.palette.text.secondary} !important`, fontSize: '12px !important' };
  const peopleText = (value: number | null) => num(value);

  return (
    <BarChart
      height={250}
      margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
      borderRadius={4}
      grid={{ horizontal: true }}
      xAxis={[
        {
          data: points.map((p) => dayLabel(p.date)),
          scaleType: 'band',
          categoryGapRatio: 0.35,
          disableTicks: true,
        },
      ]}
      yAxis={[
        {
          width: 48,
          disableLine: true,
          disableTicks: true,
          tickMinStep: 1,
          valueFormatter: (value: number) => num(value),
        },
      ]}
      series={[
        {
          data: points.map((p) => p.newUsers),
          label: 'Clientes nuevos',
          color: colors.newUsers,
          stack: 'total',
          valueFormatter: peopleText,
        },
        {
          data: points.map((p) => p.existing),
          label: 'Ya eran clientes',
          color: colors.existing,
          stack: 'total',
          valueFormatter: peopleText,
        },
      ]}
      slotProps={{ legend: { position: { vertical: 'top', horizontal: 'start' } } }}
      sx={{
        '& .MuiChartsAxis-line': { stroke: theme.palette.divider },
        '& .MuiChartsAxis-tickLabel': text,
        '& .MuiChartsGrid-line': { stroke: alpha(theme.palette.text.primary, 0.07) },
      }}
    />
  );
}

/** Registros por día: barras con clientes nuevos y los que ya eran clientes. */
export function DailyChartCard({
  points,
  hint,
  loading,
}: {
  points: DayPoint[];
  /** De qué días son las barras. */
  hint: string;
  loading: boolean;
}) {
  const hasData = points.some((p) => p.newUsers + p.existing > 0);

  return (
    <PanelCard sx={{ flex: '999 1 480px', minWidth: 0 }}>
      <CardHead
        title="Registros por día"
        hint={hint}
      />
      {loading ? (
        <Skeleton
          variant="rounded"
          height={250}
          sx={{ m: 2.25 }}
        />
      ) : !hasData ? (
        <EmptyBlock
          title="Todavía no hay registros"
          hint="Cuando alguien se registre en el sorteo, aparecerá aquí."
        />
      ) : (
        <>
          <Box sx={{ px: 1.5, py: 1.5 }}>
            <Chart points={points} />
          </Box>
          <Fold title="Ver los números de cada día">
            <DataList
              rows={[...points].reverse()}
              rowKey={(d) => d.date}
              columns={COLUMNS}
              empty={{ title: 'Sin registros', hint: '' }}
            />
          </Fold>
        </>
      )}
    </PanelCard>
  );
}
