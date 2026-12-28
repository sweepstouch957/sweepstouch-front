'use client';

import { Box, Button, Skeleton, Typography } from '@mui/material';
import { EmptyBlock, kitButton, PanelCard, SectionHeader } from '../../panel-kit';
import BarStrip from './BarStrip';
import { num, type DailyPoint } from './constants';

interface Props {
  points: DailyPoint[];
  loading: boolean;
  error: boolean;
  onRetry: () => void;
}

function Chart({ points }: { points: DailyPoint[] }) {
  const peak = points.reduce((best, p) => (p.total > best.total ? p : best), points[0]);
  const last = points[points.length - 1];

  return (
    <>
      <Typography sx={{ fontSize: 12.5, color: 'text.secondary', mb: 2 }}>
        Mismo período y mismo sorteo que los números de arriba. El día más alto fue el {peak.label},
        con {num(peak.total)}.
      </Typography>
      <BarStrip
        ariaLabel={`Registros por día, del ${points[0].label} al ${last.label}. El día más alto fue el ${peak.label}, con ${num(peak.total)}.`}
        bars={points.map((p) => ({
          key: p.date,
          value: p.total,
          tip: `${p.isToday ? 'Hoy' : p.label}: ${num(p.total)} registros`,
          partial: p.isToday,
        }))}
        startLabel={points[0].label}
        endLabel={last.isToday ? `Hoy · ${last.label}` : last.label}
      />
      {last.isToday && (
        <Typography sx={{ fontSize: 12, color: 'text.secondary', mt: 1 }}>
          La barra clara es hoy: el día todavía no termina.
        </Typography>
      )}
    </>
  );
}

/** Bloque "Registros por día" del diseño. */
export default function DailyRegistrationsCard({ points, loading, error, onRetry }: Props) {
  const empty = !points.some((p) => p.total > 0);

  return (
    <PanelCard sx={{ flex: '999 1 460px', minWidth: 0 }}>
      <SectionHeader title="Registros por día" />
      <Box sx={{ px: 2.25, py: 2 }}>
        {loading ? (
          <Skeleton
            variant="rounded"
            height={190}
          />
        ) : error ? (
          <>
            <EmptyBlock
              title="No se pudo cargar el gráfico"
              hint="Los números de arriba no dependen de él. Vuelve a intentarlo."
            />
            <Box sx={{ textAlign: 'center' }}>
              <Button
                onClick={onRetry}
                sx={kitButton.outline}
              >
                Reintentar
              </Button>
            </Box>
          </>
        ) : empty ? (
          <EmptyBlock
            title="Sin registros en este período"
            hint="Prueba con un período más largo o con todos los sorteos."
          />
        ) : (
          <Chart points={points} />
        )}
      </Box>
    </PanelCard>
  );
}
