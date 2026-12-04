'use client';

/**
 * Pantalla 1 — Resumen: las cuatro cifras del mes con su cambio frente al mes anterior, y hasta
 * cinco alertas. Cada tarjeta abre su pantalla. Presentacional.
 */
import type { CeoAlert, CeoEnvelope, CeoScreen, CeoSummary } from '@/services/ceo.service';
import { Alert, Button, Grid, Stack, Typography } from '@mui/material';
import { memo } from 'react';
import { Panel, StatCard } from './ceo-ui';
import { delta, monthLong, num, pct, usd } from './constants';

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
}: {
  envelope: CeoEnvelope<CeoSummary>;
  screens: CeoScreen[];
  onOpen: (screen: CeoScreen) => void;
}) {
  const { data, asOf } = envelope;
  const { cards, alerts, alertsTotal, month } = data;
  const open = (screen: CeoScreen) => (screens.includes(screen) ? () => onOpen(screen) : undefined);
  // % RCS cambia en puntos porcentuales, no en porcentaje.
  const rcsChange =
    cards.rcs.change == null
      ? null
      : `${cards.rcs.change > 0 ? '+' : ''}${(cards.rcs.change * 100).toFixed(1)} pts`;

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
            hint="de todos los mensajes del mes"
            source={cards.rcs.source}
            asOf={asOf}
            onClick={open('rcs')}
          />
        </Grid>
      </Grid>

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
        source="Reglas de alerta de la V1"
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
            />
          ))}
        </Stack>
      </Panel>
    </Stack>
  );
}

export default memo(SummaryScreen);
