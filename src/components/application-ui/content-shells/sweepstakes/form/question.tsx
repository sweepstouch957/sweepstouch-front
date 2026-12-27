'use client';

import { Box, Typography } from '@mui/material';
import type { ReactNode } from 'react';

export const inputSx = {
  '& .MuiOutlinedInput-root': { minHeight: 44, borderRadius: '12px', fontSize: 14 },
  '& .MuiFormHelperText-root': { mx: 0, fontSize: 12.5 },
} as const;

/**
 * Una pregunta del formulario: qué se pide, para qué sirve en una línea y el control.
 * La explicación va siempre a la vista, no escondida en un globo de ayuda.
 */
export default function Question({
  label,
  help,
  htmlFor,
  optional = false,
  error,
  children,
}: {
  label: string;
  help?: ReactNode;
  /** id del campo de texto. Sin él, el grupo se nombra con la pregunta. */
  htmlFor?: string;
  optional?: boolean;
  /** Para controles que no muestran su propio error. */
  error?: string;
  children: ReactNode;
}) {
  return (
    <Box
      role={htmlFor ? undefined : 'group'}
      aria-label={htmlFor ? undefined : label}
      sx={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 0.75 }}
    >
      <Box>
        <Typography
          component={htmlFor ? 'label' : 'div'}
          {...(htmlFor ? { htmlFor } : {})}
          sx={{ fontSize: 13.5, fontWeight: 700 }}
        >
          {label}
          {optional && (
            <Box
              component="span"
              sx={{ ml: 0.75, fontSize: 12, fontWeight: 500, color: 'text.secondary' }}
            >
              (opcional)
            </Box>
          )}
        </Typography>
        {help && (
          <Typography sx={{ fontSize: 12.5, color: 'text.secondary', lineHeight: 1.5 }}>{help}</Typography>
        )}
      </Box>
      {children}
      {error && (
        <Typography
          role="alert"
          sx={{ fontSize: 12.5, color: 'error.main' }}
        >
          {error}
        </Typography>
      )}
    </Box>
  );
}

/** Dos columnas en computadora, una en el teléfono. */
export function TwoColumns({ children }: { children: ReactNode }) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))' },
        gap: 2.5,
        alignItems: 'start',
      }}
    >
      {children}
    </Box>
  );
}
