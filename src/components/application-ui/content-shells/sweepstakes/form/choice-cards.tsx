'use client';

import { alpha, Box, Typography } from '@mui/material';

/** Opciones con su explicación a la vista: se elige leyendo, sin abrir una lista. */
export default function ChoiceCards({
  value,
  onChange,
  options,
  ariaLabel,
}: {
  value: string;
  onChange: (value: string) => void;
  options: ReadonlyArray<{ value: string; label: string; hint: string }>;
  ariaLabel: string;
}) {
  return (
    <Box
      role="radiogroup"
      aria-label={ariaLabel}
      sx={{ display: 'grid', gap: 1, gridTemplateColumns: 'repeat(auto-fit, minmax(min(210px, 100%), 1fr))' }}
    >
      {options.map((option) => {
        const on = option.value === value;
        return (
          <Box
            key={option.value}
            component="label"
            sx={{
              position: 'relative',
              px: 1.75,
              py: 1.25,
              borderRadius: '12px',
              border: '1px solid',
              borderColor: on ? 'primary.main' : 'divider',
              bgcolor: (t) => (on ? alpha(t.palette.primary.main, 0.05) : 'transparent'),
              cursor: 'pointer',
              '&:hover': { borderColor: on ? 'primary.main' : 'text.disabled' },
              '&:focus-within': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 },
            }}
          >
            {/* Radio de verdad, invisible: da flechas de teclado y lector de pantalla gratis. */}
            <Box
              component="input"
              type="radio"
              name={ariaLabel}
              checked={on}
              onChange={() => onChange(option.value)}
              aria-label={option.label}
              sx={{ position: 'absolute', opacity: 0, width: 1, height: 1 }}
            />
            <Typography sx={{ fontSize: 13.5, fontWeight: 700, color: on ? 'primary.main' : 'text.primary' }}>
              {option.label}
            </Typography>
            <Typography sx={{ mt: 0.25, fontSize: 12.5, color: 'text.secondary', lineHeight: 1.45 }}>
              {option.hint}
            </Typography>
          </Box>
        );
      })}
    </Box>
  );
}
