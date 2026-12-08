'use client';

/**
 * Morosidad de hoy: % de la cartera vencida (con gracia: las facturas vencen el día que se
 * emiten), rankings por semanas y por dinero, y conciliación — las tiendas que a su ritmo no
 * salen de la deuda (pagan menos de lo que se les factura, no pagan, o arrastran deuda vieja).
 * Mismos cálculos que la app del CEO. Presentacional.
 */
import type { CeoCollections, CeoDebtor, CeoDebtStatus, CeoEnvelope } from '@/services/ceo.service';
import {
  Box,
  Chip,
  Grid,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tabs,
  Typography,
} from '@mui/material';
import { memo, useMemo, useState } from 'react';
import { Panel, StatCard } from './ceo-ui';
import { num, pct, usd0 } from './constants';

type View = 'weeks' | 'money' | 'trapped';

const STATUS: Record<
  CeoDebtStatus,
  { color: 'error' | 'warning' | 'success'; label: (d: CeoDebtor) => string }
> = {
  growing: { color: 'error', label: (d) => `Sube ${usd0(d.flow?.netWeekly)}/sem` },
  noPayments: { color: 'error', label: () => 'Sin pagos' },
  stuck: { color: 'warning', label: (d) => `Deuda vieja ${usd0(d.flow?.oldDebt)}` },
  clearing: { color: 'success', label: () => 'Al día' },
};

function CollectionsPanel({ envelope }: { envelope: CeoEnvelope<CeoCollections> }) {
  const { data: c, asOf, source } = envelope;
  const [view, setView] = useState<View>('trapped');
  const t = c.thresholds;

  const rows = useMemo(() => {
    if (view === 'weeks')
      return c.debtors
        .filter((d) => d.weeks > 0)
        .sort((a, b) => b.weeks - a.weeks || b.balance - a.balance);
    if (view === 'money') return c.debtors;
    return c.debtors
      .filter((d) => d.flow?.trapped)
      .sort((a, b) => (b.flow?.netWeekly ?? 0) - (a.flow?.netWeekly ?? 0) || b.balance - a.balance);
  }, [c.debtors, view]);
  const clearing = c.debtors.filter((d) => d.flow?.status === 'clearing').length;

  return (
    <Panel
      title="Morosidad de hoy"
      subtitle={`Moroso = más de ${t.graceDays} días de vencido (las facturas vencen el día que se emiten)`}
      source={source}
      asOf={asOf}
    >
      <Grid
        container
        spacing={2}
        sx={{ mb: 2 }}
      >
        <Grid
          item
          xs={6}
          md={3}
        >
          <StatCard
            label="Morosidad"
            value={pct(c.overdueRate)}
            hint={`${usd0(c.overdue)} de ${usd0(c.total)} por cobrar`}
          />
        </Grid>
        <Grid
          item
          xs={6}
          md={3}
        >
          <StatCard
            label="Tiendas morosas"
            value={num(c.lateStores)}
            hint={
              c.lateStoresRate == null ? undefined : `${pct(c.lateStoresRate)} de las facturadas`
            }
          />
        </Grid>
        <Grid
          item
          xs={6}
          md={3}
        >
          <StatCard
            label={`Deben ${t.manyWeeks}+ semanas / ${usd0(t.bigDebt)}+`}
            value={`${num(c.manyWeeks)} / ${num(c.bigDebt)}`}
            hint="por antigüedad / por saldo"
          />
        </Grid>
        <Grid
          item
          xs={6}
          md={3}
        >
          <StatCard
            label="No salen a este ritmo"
            value={num(c.trapped.stores)}
            hint={`deben ${usd0(c.trapped.balance)} · sube ${usd0(c.trapped.growingWeekly)}/sem`}
          />
        </Grid>
      </Grid>

      <Tabs
        value={view}
        onChange={(_, v: View) => setView(v)}
        sx={{ mb: 1 }}
      >
        <Tab
          value="trapped"
          label="No salen (conciliación)"
        />
        <Tab
          value="weeks"
          label="Más semanas"
        />
        <Tab
          value="money"
          label="Más dinero"
        />
      </Tabs>
      {view === 'trapped' && (
        <Typography sx={{ fontSize: 12.5, color: 'text.secondary', mb: 1 }}>
          Facturas de {t.flowWeeks} semanas que ya deberían estar pagadas (de hace más de{' '}
          {Math.round(t.payLagDays / 7)} semanas, para no contar el atraso normal). Si se le
          facturan $500 por semana y de eso paga $400, la deuda sube $100 cada semana.{' '}
          {clearing > 0 && `${clearing} tiendas más con saldo van al día.`}
        </Typography>
      )}

      <Box sx={{ overflowX: 'auto' }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>#</TableCell>
              <TableCell>Tienda</TableCell>
              <TableCell align="right">Debe</TableCell>
              <TableCell align="right">Semanas vencida</TableCell>
              <TableCell align="right">Sem. de facturación</TableCell>
              <TableCell align="right">Facturado/sem</TableCell>
              <TableCell align="right">Pagado/sem</TableCell>
              <TableCell>Ritmo</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.slice(0, 50).map((d, i) => (
              <TableRow key={d.id}>
                <TableCell sx={{ color: 'text.secondary' }}>{i + 1}</TableCell>
                <TableCell sx={{ maxWidth: 320 }}>
                  <Typography sx={{ fontSize: 13 }}>{d.name}</Typography>
                  {d.unlinked && (
                    <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>
                      Sin tienda vinculada
                    </Typography>
                  )}
                </TableCell>
                <TableCell
                  align="right"
                  sx={{ fontWeight: 700, color: d.balance >= t.bigDebt ? 'error.main' : undefined }}
                >
                  {usd0(d.balance)}
                </TableCell>
                <TableCell
                  align="right"
                  sx={{ color: d.weeks >= t.manyWeeks ? 'error.main' : undefined }}
                >
                  {d.weeks}
                </TableCell>
                <TableCell align="right">
                  {d.weeksBehind == null ? '—' : d.weeksBehind.toFixed(1)}
                </TableCell>
                <TableCell align="right">{usd0(d.flow?.billedWeekly)}</TableCell>
                <TableCell align="right">{usd0(d.flow?.paidWeekly)}</TableCell>
                <TableCell>
                  {d.flow ? (
                    <Chip
                      size="small"
                      variant="outlined"
                      color={STATUS[d.flow.status].color}
                      label={STATUS[d.flow.status].label(d)}
                      sx={{ height: 20, fontSize: 11, fontWeight: 700 }}
                    />
                  ) : (
                    <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>—</Typography>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {rows.length === 0 && (
          <Typography sx={{ fontSize: 13, color: 'text.secondary', py: 2 }}>
            Nadie en esta lista.
          </Typography>
        )}
        {rows.length > 50 && (
          <Stack sx={{ pt: 1 }}>
            <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
              Se muestran 50 de {rows.length}.
            </Typography>
          </Stack>
        )}
      </Box>
    </Panel>
  );
}

export default memo(CollectionsPanel);
