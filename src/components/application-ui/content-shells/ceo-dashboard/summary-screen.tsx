'use client';

/**
 * Pantalla 1 — Resumen: las cuatro cifras del mes con su cambio frente al mes anterior, las
 * metas del CEO contra lo real y hasta cinco alertas (cada una lleva a su pantalla de detalle).
 * Presentacional.
 */
import type {
  CeoAlert,
  CeoCollections,
  CeoEnvelope,
  CeoGoalRow,
  CeoPace,
  CeoPacePeriod,
  CeoScreen,
  CeoSummary,
} from '@/services/ceo.service';
import { Alert, Box, Button, Chip, Grid, LinearProgress, Stack, Typography } from '@mui/material';
import { memo } from 'react';
import { Panel, StatCard } from './ceo-ui';
import { delta, monthLong, num, pct, points, usd, usd0 } from './constants';
import PacePanel from './pace-panel';

/** Estado de una meta: siempre con texto, nunca sólo con color. */
const GOAL_STATE = {
  met: { label: 'Cumplida', color: 'success' },
  missed: { label: 'No cumplida', color: 'error' },
  open: { label: 'En curso', color: 'primary' },
} as const;

const GoalRow = memo(function GoalRow({ goal }: { goal: CeoGoalRow }) {
  const show = (n: number | null) => (goal.unit === 'usd' ? usd0(n) : num(n));
  const state = GOAL_STATE[goal.met == null ? 'open' : goal.met ? 'met' : 'missed'];
  return (
    <Box>
      <Stack
        direction="row"
        alignItems="center"
        gap={1}
        flexWrap="wrap"
      >
        <Typography sx={{ fontSize: 13.5, fontWeight: 700, flex: 1, minWidth: 140 }}>
          {goal.label}
        </Typography>
        <Typography sx={{ fontSize: 13 }}>
          <b>{show(goal.actual)}</b>{' '}
          <Box
            component="span"
            sx={{ color: 'text.secondary' }}
          >
            {goal.kind === 'cap' ? 'de un tope de' : 'de'} {show(goal.goal)}
            {goal.progress != null ? ` · ${pct(goal.progress, 0)}` : ''}
          </Box>
        </Typography>
        <Chip
          size="small"
          variant="outlined"
          color={state.color}
          label={state.label}
          sx={{ height: 20, fontSize: 11, fontWeight: 700 }}
        />
      </Stack>
      <LinearProgress
        variant="determinate"
        color={state.color}
        value={Math.min(100, Math.round((goal.progress ?? 0) * 100))}
        aria-label={`${goal.label}: ${pct(goal.progress, 0)} de la meta`}
        sx={{ height: 8, borderRadius: 4, mt: 0.75 }}
      />
      {goal.projected != null && (
        <Typography sx={{ fontSize: 12, color: 'text.secondary', mt: 0.5 }}>
          Cierre proyectado del mes: {show(goal.projected)}
        </Typography>
      )}
    </Box>
  );
});

const SEVERITY = { bad: 'error', warn: 'warning', info: 'info' } as const;

export const AlertItem = memo(function AlertItem({
  alert,
  action,
}: {
  alert: CeoAlert;
  action?: React.ReactNode;
}) {
  return (
    <Alert
      severity={SEVERITY[alert.level]}
      action={action}
      sx={{ fontSize: 13, alignItems: 'center' }}
    >
      {alert.text}
      <Typography sx={{ fontSize: 11.5, opacity: 0.8 }}>Regla: {alert.rule}</Typography>
    </Alert>
  );
});

function SummaryScreen({
  envelope,
  screens,
  onOpen,
  onEditSettings,
  pace,
  pacePeriod,
  onPacePeriod,
  collections,
}: {
  envelope: CeoEnvelope<CeoSummary>;
  /** Siempre "hoy": lo que va de la semana/mes contra los 3 periodos anteriores. */
  pace?: CeoEnvelope<CeoPace>;
  pacePeriod: CeoPacePeriod;
  onPacePeriod: (p: CeoPacePeriod) => void;
  /** Morosidad de hoy (sólo quien ve Decisiones). */
  collections?: CeoEnvelope<CeoCollections>;
  screens: CeoScreen[];
  onOpen: (screen: CeoScreen) => void;
  /** Sólo quien puede cambiar las metas y la lista del resumen semanal. */
  onEditSettings?: () => void;
}) {
  const { data, asOf } = envelope;
  const { cards, alerts, alertsTotal, month } = data;
  const goals = data.goals ?? [];
  const open = (screen: CeoScreen) => (screens.includes(screen) ? () => onOpen(screen) : undefined);
  // % RCS cambia en puntos porcentuales, no en porcentaje.
  const rcsChange = points(cards.rcs.change);

  return (
    <Stack gap={2}>
      <Grid
        container
        spacing={2}
      >
        <Grid
          item
          xs={12}
          sm={6}
          lg={3}
        >
          <StatCard
            label="Ingreso total"
            value={usd(cards.revenue.value)}
            change={delta(cards.revenue.change)}
            avgChange={delta(cards.revenue.vsAvg3)}
            hint="Campañas, membresía, opt-ins y altas"
            source={cards.revenue.source}
            asOf={asOf}
            onClick={open('stores')}
          />
        </Grid>
        <Grid
          item
          xs={12}
          sm={6}
          lg={3}
        >
          <StatCard
            label="Margen de mensajería"
            value={usd(cards.margin.value)}
            change={delta(cards.margin.change)}
            avgChange={delta(cards.margin.vsAvg3)}
            estimated={cards.margin.estimated}
            hint={`Costo Infobip ${usd(cards.margin.cost)}`}
            source={cards.margin.source}
            asOf={asOf}
            onClick={open('costs')}
          />
        </Grid>
        <Grid
          item
          xs={12}
          sm={6}
          lg={3}
        >
          <StatCard
            label="Audiencia activa"
            value={num(cards.audience.value)}
            change={delta(cards.audience.change)}
            avgChange={delta(cards.audience.vsAvg3)}
            hint={`de ${num(cards.audience.total)} contactos totales`}
            source={cards.audience.source}
            asOf={asOf}
            onClick={open('audience')}
          />
        </Grid>
        <Grid
          item
          xs={12}
          sm={6}
          lg={3}
        >
          <StatCard
            label="Mensajes por RCS"
            value={pct(cards.rcs.value)}
            change={rcsChange}
            avgChange={points(cards.rcs.vsAvg3)}
            hint="de todos los mensajes del mes"
            source={cards.rcs.source}
            asOf={asOf}
            onClick={open('rcs')}
          />
        </Grid>
      </Grid>

      <PacePanel
        envelope={pace}
        period={pacePeriod}
        onPeriod={onPacePeriod}
      />

      {collections && (
        <Grid
          container
          spacing={2}
        >
          <Grid
            item
            xs={12}
            md={6}
          >
            <StatCard
              label="Morosidad (hoy)"
              value={pct(collections.data.overdueRate)}
              hint={`${usd0(collections.data.overdue)} vencido de ${usd0(
                collections.data.total
              )} · ${num(collections.data.manyWeeks)} deben ${
                collections.data.thresholds.manyWeeks
              }+ semanas · ${num(collections.data.bigDebt)} deben ${usd0(
                collections.data.thresholds.bigDebt
              )}+`}
              source={collections.source}
              asOf={collections.asOf}
              onClick={open('decisions')}
            />
          </Grid>
          <Grid
            item
            xs={12}
            md={6}
          >
            <StatCard
              label="No salen a este ritmo"
              value={num(collections.data.trapped.stores)}
              hint={`deben ${usd0(collections.data.trapped.balance)} · su deuda sube ${usd0(
                collections.data.trapped.growingWeekly
              )} por semana`}
              source={collections.source}
              asOf={collections.asOf}
              onClick={open('decisions')}
            />
          </Grid>
        </Grid>
      )}

      <Panel
        title={`Metas · ${monthLong(month)}`}
        subtitle={
          data.inProgress
            ? 'Mes en curso: lo acumulado va parcial; el costo se mide contra su cierre proyectado'
            : undefined
        }
        action={
          onEditSettings ? (
            <Button
              size="small"
              onClick={onEditSettings}
            >
              Metas y resumen semanal
            </Button>
          ) : undefined
        }
        source="Metas cargadas en el tablero · real de Infobip y QuickBooks"
        asOf={asOf}
      >
        {goals.length === 0 ? (
          <Typography sx={{ fontSize: 13, color: 'text.secondary', py: 1 }}>
            Todavía no hay metas cargadas.
            {onEditSettings
              ? ' Cárgalas en "Metas y resumen semanal" para medir el mes contra ellas.'
              : ''}
          </Typography>
        ) : (
          <Grid
            container
            spacing={2.5}
          >
            {goals.map((g) => (
              <Grid
                key={g.key}
                item
                xs={12}
                md={6}
              >
                <GoalRow goal={g} />
              </Grid>
            ))}
          </Grid>
        )}
      </Panel>

      <Panel
        title={`Alertas · ${monthLong(month)}`}
        subtitle={
          alertsTotal > alerts.length ? `Se muestran ${alerts.length} de ${alertsTotal}` : undefined
        }
        action={
          screens.includes('alerts') && alertsTotal > 0 ? (
            <Button
              size="small"
              onClick={() => onOpen('alerts')}
            >
              Ver todas
            </Button>
          ) : undefined
        }
        source="Reglas de alerta del tablero"
        asOf={asOf}
      >
        <Stack gap={1}>
          {alerts.length === 0 && (
            <Typography sx={{ fontSize: 13, color: 'text.secondary', py: 2 }}>
              Sin alertas este mes.
            </Typography>
          )}
          {alerts.map((a) => (
            <AlertItem
              key={`${a.code}-${a.text}`}
              alert={a}
              action={
                a.screen && a.screen !== 'summary' && screens.includes(a.screen) ? (
                  <Button
                    color="inherit"
                    size="small"
                    onClick={() => onOpen(a.screen as CeoScreen)}
                  >
                    Ver detalle
                  </Button>
                ) : undefined
              }
            />
          ))}
        </Stack>
      </Panel>
    </Stack>
  );
}

export default memo(SummaryScreen);
