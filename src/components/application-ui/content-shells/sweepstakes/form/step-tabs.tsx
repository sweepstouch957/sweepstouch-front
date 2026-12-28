'use client';

import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import { alpha, Box } from '@mui/material';
import { STEPS } from './form-model';

/** Los cuatro pasos. En el teléfono sólo el actual dice su nombre; los demás, su número. */
export default function StepTabs({
  current,
  done,
  failed,
  onSelect,
}: {
  current: number;
  /** Pasos ya vistos y completos. */
  done: (index: number) => boolean;
  failed: (index: number) => boolean;
  onSelect: (index: number) => void;
}) {
  return (
    <Box
      component="ol"
      aria-label="Pasos para armar el sorteo"
      sx={{ listStyle: 'none', m: 0, p: 0, display: 'flex', gap: 0.75 }}
    >
      {STEPS.map((step, i) => {
        const on = i === current;
        const color = failed(i) ? 'error.main' : on || done(i) ? 'primary.main' : 'text.secondary';
        return (
          <Box
            component="li"
            key={step.key}
            sx={{ flex: { xs: on ? '1 1 auto' : '0 0 auto', sm: '1 1 0' }, minWidth: 0 }}
          >
            <Box
              component="button"
              type="button"
              aria-current={on ? 'step' : undefined}
              aria-label={`Paso ${i + 1}: ${step.label}${failed(i) ? ', falta algo' : ''}`}
              onClick={() => onSelect(i)}
              sx={{
                width: '100%',
                minHeight: 44,
                px: 1.25,
                display: 'flex',
                alignItems: 'center',
                justifyContent: { xs: 'center', sm: 'flex-start' },
                gap: 1,
                border: '1px solid',
                borderColor: on ? 'primary.main' : 'divider',
                borderRadius: '12px',
                bgcolor: 'background.paper',
                color: on ? 'primary.main' : 'text.secondary',
                fontFamily: 'inherit',
                fontSize: 13,
                fontWeight: on ? 700 : 600,
                cursor: 'pointer',
                '&:hover': { borderColor: on ? 'primary.main' : 'text.disabled' },
                '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 },
              }}
            >
              <Box
                aria-hidden
                sx={{
                  width: 24,
                  height: 24,
                  flexShrink: 0,
                  display: 'grid',
                  placeItems: 'center',
                  borderRadius: '50%',
                  fontSize: 12,
                  fontWeight: 700,
                  color,
                  bgcolor: (t) => alpha(on || done(i) ? t.palette.primary.main : t.palette.text.primary, 0.08),
                }}
              >
                {done(i) && !on && !failed(i) ? <CheckRoundedIcon sx={{ fontSize: 16 }} /> : i + 1}
              </Box>
              <Box
                component="span"
                sx={{
                  display: { xs: on ? 'block' : 'none', sm: 'block' },
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {step.label}
              </Box>
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}
