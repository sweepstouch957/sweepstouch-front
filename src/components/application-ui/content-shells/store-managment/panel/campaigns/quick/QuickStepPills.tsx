'use client';

import CalendarTodayRoundedIcon from '@mui/icons-material/CalendarTodayRounded';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import FlashOnRoundedIcon from '@mui/icons-material/FlashOnRounded';
import { alpha, Box, Stack, useTheme } from '@mui/material';

const STEPS = [
  { label: 'Fechas', icon: <CalendarTodayRoundedIcon sx={{ fontSize: 14 }} /> },
  { label: 'Imagen', icon: <FlashOnRoundedIcon sx={{ fontSize: 14 }} /> },
  { label: 'Confirmar', icon: <CheckRoundedIcon sx={{ fontSize: 14 }} /> },
];

export const LAST_QUICK_STEP = STEPS.length - 1;

/** Pasos de la campaña rápida, en píldoras. Sólo se puede volver a un paso ya hecho. */
export default function QuickStepPills({
  step,
  onGoBack,
}: {
  step: number;
  onGoBack: (step: number) => void;
}) {
  const theme = useTheme();
  const accent = theme.palette.primary.main;
  const success = theme.palette.success.main;

  return (
    <Stack
      direction="row"
      spacing={0.5}
    >
      {STEPS.map((s, i) => {
        const done = step > i;
        const active = step === i;
        return (
          <Box
            key={s.label}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 0.5,
              px: 1.5,
              py: 0.5,
              borderRadius: 5,
              fontSize: 11,
              fontWeight: active ? 700 : 400,
              color: done ? success : active ? accent : 'text.disabled',
              bgcolor: done ? alpha(success, 0.08) : active ? alpha(accent, 0.1) : 'transparent',
              border: `1px solid ${
                done ? alpha(success, 0.2) : active ? alpha(accent, 0.25) : theme.palette.divider
              }`,
              transition: 'all 0.2s',
              cursor: done ? 'pointer' : 'default',
            }}
            onClick={() => {
              if (done) onGoBack(i);
            }}
          >
            {done ? <CheckRoundedIcon sx={{ fontSize: 11 }} /> : s.icon}
            <Box
              component="span"
              sx={{ display: { xs: 'none', md: 'inline' } }}
            >
              {s.label}
            </Box>
          </Box>
        );
      })}
    </Stack>
  );
}
