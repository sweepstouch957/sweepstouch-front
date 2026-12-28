'use client';

import { alpha, Box, Skeleton, Stack, Typography, useTheme } from '@mui/material';
import { PanelCard, SectionHeader } from '../../panel-kit';
import { money, num } from '../sweepstakes/constants';
import { stackHeights, type TrendMonth } from './use-store-optin';

const BAR_AREA = 140;
const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1).replace('.', '');

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <Stack
      direction="row"
      alignItems="center"
      gap={0.75}
    >
      <Box
        aria-hidden
        sx={{ width: 12, height: 12, borderRadius: '3px', bgcolor: color }}
      />
      <Typography sx={{ fontSize: 12.5, fontWeight: 600 }}>{label}</Typography>
    </Stack>
  );
}

function MonthColumn({ month, max, light }: { month: TrendMonth; max: number; light: string }) {
  const heights = stackHeights(month.sent, month.skipped, max);
  const name = capitalize(month.label);

  return (
    <Stack
      component="li"
      gap={0.75}
      sx={{ minWidth: 0 }}
    >
      {month.loading ? (
        <Skeleton
          variant="rounded"
          height={BAR_AREA}
        />
      ) : month.error ? (
        <Stack
          alignItems="center"
          justifyContent="center"
          sx={{ height: BAR_AREA, borderRadius: '6px', border: '1px dashed', borderColor: 'divider' }}
        >
          <Typography sx={{ fontSize: 12, color: 'text.secondary', textAlign: 'center' }}>
            No cargó
          </Typography>
        </Stack>
      ) : (
        <Stack
          justifyContent="flex-end"
          title={`${name}: ${num(month.sent)} con mensaje, ${num(month.skipped)} sin mensaje`}
          sx={{ height: BAR_AREA, borderBottom: '1px solid', borderColor: 'divider' }}
        >
          <Box
            sx={{ height: `${heights.skipped}%`, bgcolor: light, borderRadius: '6px 6px 0 0' }}
          />
          <Box
            sx={{
              height: `${heights.sent}%`,
              bgcolor: 'primary.main',
              // Sin registros sin mensaje, la barra rosa es la que lleva la esquina redonda.
              borderRadius: heights.skipped ? 0 : '6px 6px 0 0',
            }}
          />
        </Stack>
      )}
      <Typography sx={{ fontSize: 12.5, fontWeight: 700 }}>{name}</Typography>
      <Typography sx={{ fontSize: 12, color: 'text.secondary', fontVariantNumeric: 'tabular-nums' }}>
        {month.loading ? '…' : month.error ? '—' : money(month.cost)}
      </Typography>
    </Stack>
  );
}

interface Props {
  months: TrendMonth[];
  max: number;
}

/** Bloque "Últimos 6 meses": registros con y sin mensaje por mes, y lo que costó cada uno. */
export default function OptinTrendCard({ months, max }: Props) {
  const theme = useTheme();
  const light = alpha(theme.palette.primary.main, 0.35);

  return (
    <PanelCard>
      <SectionHeader
        title="Últimos 6 meses"
        action={
          <Stack
            direction="row"
            flexWrap="wrap"
            gap={1.75}
          >
            <Legend
              color={theme.palette.primary.main}
              label="Con mensaje"
            />
            <Legend
              color={light}
              label="Sin mensaje"
            />
          </Stack>
        }
      />
      <Box sx={{ px: 2.25, py: 2 }}>
        <Box
          component="ul"
          sx={{
            listStyle: 'none',
            m: 0,
            p: 0,
            display: 'grid',
            gridTemplateColumns: `repeat(${months.length}, minmax(0, 1fr))`,
            gap: { xs: 0.75, sm: 1.5 },
          }}
        >
          {months.map((month) => (
            <MonthColumn
              key={month.key}
              month={month}
              max={max}
              light={light}
            />
          ))}
        </Box>
        <Typography sx={{ fontSize: 12.5, color: 'text.secondary', mt: 1.75, lineHeight: 1.5 }}>
          «Sin mensaje» son registros de clientes inactivos o hechos con la opción «Nada»: no se
          cobran. Estos mensajes no aparecen en Campañas. El costo es una estimación con la tarifa
          de la opción elegida arriba.
        </Typography>
      </Box>
    </PanelCard>
  );
}
