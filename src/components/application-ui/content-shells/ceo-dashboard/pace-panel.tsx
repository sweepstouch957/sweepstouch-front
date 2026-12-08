'use client';

/**
 * "A esta altura de la semana / del mes": lo que va del periodo contra el mismo tramo de los 3
 * anteriores (promedio y hace 3). Hoy 8 dic → mes: 1–8 dic contra 1–8 nov, oct y sep; semana:
 * lun–mar contra lun–mar de las 3 semanas anteriores. Siempre "hoy", no depende del mes elegido.
 * Presentacional.
 */
import type { CeoEnvelope, CeoPace, CeoPaceKpi, CeoPacePeriod } from '@/services/ceo.service';
import {
  Box,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import { memo } from 'react';
import { Panel } from './ceo-ui';
import { dayRange, delta, num, usd0 } from './constants';

const show = (k: CeoPaceKpi, n: number) => (k.unit === 'usd' ? usd0(n) : num(n));

const Change = ({ value }: { value: number | null }) => (
  <Box
    component="span"
    sx={{
      fontWeight: 700,
      color:
        value == null || value === 0 ? 'text.secondary' : value > 0 ? 'success.main' : 'error.main',
    }}
  >
    {delta(value) ?? '—'}
  </Box>
);

function PacePanel({
  envelope,
  period,
  onPeriod,
}: {
  envelope?: CeoEnvelope<CeoPace>;
  period: CeoPacePeriod;
  onPeriod: (p: CeoPacePeriod) => void;
}) {
  const p = envelope?.data;
  const ready = p && p.period === period && p.windows.length >= 4;
  const noun = period === 'week' ? 'las 3 semanas anteriores' : 'los 3 meses anteriores';
  return (
    <Panel
      title={period === 'week' ? 'A esta altura de la semana' : 'A esta altura del mes'}
      subtitle={
        ready
          ? `${dayRange(
              p.windows[0]
            )} contra el mismo tramo de ${noun} · siempre hoy, no depende del mes elegido`
          : undefined
      }
      action={
        <ToggleButtonGroup
          size="small"
          exclusive
          value={period}
          onChange={(_, v: CeoPacePeriod | null) => v && onPeriod(v)}
        >
          <ToggleButton value="week">Semana a semana</ToggleButton>
          <ToggleButton value="month">Mes a mes</ToggleButton>
        </ToggleButtonGroup>
      }
      source={envelope?.source ?? 'QuickBooks + campañas + clientes'}
      asOf={envelope?.asOf}
    >
      {!ready ? (
        <Skeleton
          variant="rounded"
          height={220}
        />
      ) : (
        <Box sx={{ overflowX: 'auto' }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell />
                <TableCell align="right">{dayRange(p.windows[0])}</TableCell>
                {p.windows.slice(1).map((w) => (
                  <TableCell
                    key={w.from}
                    align="right"
                    sx={{ color: 'text.secondary' }}
                  >
                    {dayRange(w)}
                  </TableCell>
                ))}
                <TableCell align="right">Prom. 3</TableCell>
                <TableCell align="right">vs prom.</TableCell>
                <TableCell align="right">vs hace 3</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {p.kpis.map((k) => (
                <TableRow key={k.key}>
                  <TableCell>
                    <Typography sx={{ fontSize: 13, fontWeight: 700 }}>{k.label}</Typography>
                    <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>
                      {k.source}
                    </Typography>
                  </TableCell>
                  <TableCell
                    align="right"
                    sx={{ fontWeight: 800 }}
                  >
                    {show(k, k.value)}
                  </TableCell>
                  {k.before.map((v, i) => (
                    <TableCell
                      key={p.windows[i + 1]?.from ?? i}
                      align="right"
                      sx={{ color: 'text.secondary' }}
                    >
                      {show(k, v)}
                    </TableCell>
                  ))}
                  <TableCell align="right">{show(k, k.avg3)}</TableCell>
                  <TableCell align="right">
                    <Change value={k.vsAvg3} />
                  </TableCell>
                  <TableCell align="right">
                    <Change value={k.vs3Ago} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
      )}
    </Panel>
  );
}

export default memo(PacePanel);
