'use client';

import { alpha, Box, Stack, Typography, useTheme } from '@mui/material';

export interface Bar {
  key: string;
  value: number;
  /** Lo que se lee al pasar el cursor: "12 dic: 83 registros". */
  tip: string;
  /** Barra más clara: un dato que todavía no está completo (hoy, la semana en curso). */
  partial?: boolean;
}

interface Props {
  bars: Bar[];
  /** Resumen del gráfico para lectores de pantalla. */
  ariaLabel: string;
  startLabel: string;
  endLabel: string;
  height?: number;
}

/** Con muchas barras la separación se come el dibujo. */
const gapFor = (count: number) => (count <= 31 ? '6px' : count <= 92 ? '2px' : '1px');

/**
 * Barras simples del diseño: una por día (o semana), sin ejes. La primera y la
 * última etiqueta ubican el período; el valor exacto sale al pasar el cursor.
 */
export default function BarStrip({ bars, ariaLabel, startLabel, endLabel, height = 160 }: Props) {
  const theme = useTheme();
  const max = Math.max(1, ...bars.map((b) => b.value));

  return (
    <Box>
      <Box
        role="img"
        aria-label={ariaLabel}
        sx={{
          display: 'flex',
          alignItems: 'flex-end',
          gap: gapFor(bars.length),
          height,
          borderBottom: '1px solid',
          borderColor: 'divider',
        }}
      >
        {bars.map((bar) => (
          <Box
            key={bar.key}
            title={bar.tip}
            sx={{
              flex: 1,
              minWidth: 0,
              // Un día con pocos registros igual se ve; uno sin registros, no.
              height: bar.value > 0 ? `${Math.max((bar.value / max) * 100, 2)}%` : 0,
              bgcolor: bar.partial ? alpha(theme.palette.primary.main, 0.35) : 'primary.main',
              borderRadius: bars.length <= 31 ? '6px 6px 0 0' : '2px 2px 0 0',
            }}
          />
        ))}
      </Box>
      <Stack
        direction="row"
        justifyContent="space-between"
        gap={1}
        sx={{ mt: 0.75 }}
      >
        <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{startLabel}</Typography>
        <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{endLabel}</Typography>
      </Stack>
    </Box>
  );
}
