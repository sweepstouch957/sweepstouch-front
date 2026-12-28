'use client';

import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import { alpha, Box, Typography } from '@mui/material';
import { STEPS } from './mms-model';
import type { StepNumber } from './types';

type Props = {
  current: StepNumber;
  /** Con productos leídos se puede ir a cualquier paso; sin ellos sólo al primero. */
  unlocked: boolean;
  onChange: (step: StepNumber) => void;
};

/** Los cuatro pasos en una fila: dónde estás, qué ya hiciste y qué falta. */
export default function StepsBar({ current, unlocked, onChange }: Props) {
  return (
    <Box
      component="nav"
      aria-label="Pasos para armar el MMS"
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' },
        gap: 1,
      }}
    >
      {STEPS.map((step) => {
        const isCurrent = step.number === current;
        const done = step.number < current;
        const locked = step.number > 1 && !unlocked;
        return (
          <Box
            key={step.number}
            component="button"
            type="button"
            disabled={locked}
            aria-current={isCurrent ? 'step' : undefined}
            aria-label={`Paso ${step.number}: ${step.label}${done ? ' (listo)' : ''}`}
            title={locked ? 'Primero sube el flyer y lee sus productos' : undefined}
            onClick={() => onChange(step.number)}
            sx={{
              minHeight: 48,
              px: 1.5,
              display: 'flex',
              alignItems: 'center',
              gap: 1.25,
              minWidth: 0,
              textAlign: 'left',
              fontFamily: 'inherit',
              color: 'text.primary',
              bgcolor: 'background.paper',
              border: '1px solid',
              borderColor: isCurrent ? 'primary.main' : 'divider',
              borderRadius: '12px',
              cursor: 'pointer',
              '&:hover:not(:disabled)': { borderColor: 'primary.main' },
              '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main' },
              '&:disabled': { cursor: 'not-allowed', color: 'text.disabled' },
            }}
          >
            <Box
              aria-hidden
              sx={{
                width: 26,
                height: 26,
                flexShrink: 0,
                borderRadius: '50%',
                display: 'grid',
                placeItems: 'center',
                fontSize: 12.5,
                fontWeight: 700,
                color: isCurrent ? 'primary.main' : done ? 'success.dark' : 'text.secondary',
                bgcolor: (t) =>
                  isCurrent
                    ? alpha(t.palette.primary.main, 0.12)
                    : done
                      ? alpha(t.palette.success.main, 0.12)
                      : alpha(t.palette.text.primary, 0.05),
              }}
            >
              {done ? <CheckRoundedIcon sx={{ fontSize: 16 }} /> : step.number}
            </Box>
            <Typography
              component="span"
              sx={{ fontSize: 13, fontWeight: isCurrent ? 700 : 600, color: 'inherit', minWidth: 0 }}
            >
              {step.label}
            </Typography>
          </Box>
        );
      })}
    </Box>
  );
}
