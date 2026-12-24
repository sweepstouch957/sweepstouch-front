'use client';

import { alpha, Box, Button, type Theme } from '@mui/material';
import type { Prize } from './use-prizes';

const muted = { color: 'text.secondary' } as const;

const payButtonSx = (theme: Theme) => ({
  minHeight: 34,
  px: 1.5,
  borderRadius: '10px',
  border: '1px solid',
  borderColor: alpha(theme.palette.warning.main, 0.5),
  bgcolor: alpha(theme.palette.warning.main, 0.1),
  color: 'warning.dark',
  fontSize: 12.5,
  fontWeight: 700,
  textTransform: 'none',
  whiteSpace: 'nowrap',
  '&:hover': { bgcolor: alpha(theme.palette.warning.main, 0.18) },
});

interface Props {
  prize?: Prize;
  cashierName: string;
  disabled?: boolean;
  /** Abre la confirmación del pago; nunca paga directo. */
  onPay: () => void;
}

/** Columna «Premio»: el botón para pagar el que ya ganó, o cuánto le falta para el siguiente. */
export function PrizeCell({ prize, cashierName, disabled, onPay }: Props) {
  if (!prize || prize.state === 'error') return <Box sx={muted}>—</Box>;
  if (prize.state === 'loading') return <Box sx={muted}>…</Box>;

  if (prize.pending.length) {
    const many = prize.pending.length > 1 ? ` (${prize.pending.length})` : '';
    return (
      <Button
        sx={payButtonSx}
        disabled={disabled}
        aria-label={`Pagar premio de ${cashierName}`}
        onClick={(event) => {
          event.stopPropagation();
          onPay();
        }}
      >
        Pagar premio{many}
      </Button>
    );
  }

  if (prize.missing === null) return <Box sx={muted}>—</Box>;
  return (
    <Box
      sx={muted}
      title={`Le faltan ${prize.missing.toLocaleString('es')} números nuevos para su siguiente premio`}
    >
      Le faltan {prize.missing.toLocaleString('es')}
    </Box>
  );
}
