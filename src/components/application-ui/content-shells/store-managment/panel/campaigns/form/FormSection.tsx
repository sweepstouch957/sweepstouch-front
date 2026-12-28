'use client';

import { alpha, Box, Stack, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { PanelCard } from '../../../panel-kit';

/** Tarjeta numerada del formulario: el número dice en qué paso va y cuántos faltan. */
export default function FormSection({
  step,
  title,
  hint,
  action,
  children,
}: {
  step: number;
  title: string;
  hint?: string;
  /** Botón o chip a la derecha del título. */
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <PanelCard sx={{ p: { xs: 2, sm: 2.25 }, overflow: 'visible' }}>
      <Stack
        direction="row"
        alignItems="center"
        gap={1.25}
        sx={{ mb: 2 }}
      >
        <Box
          aria-hidden
          sx={{
            width: 26,
            height: 26,
            flexShrink: 0,
            display: 'grid',
            placeItems: 'center',
            borderRadius: '50%',
            fontSize: 12.5,
            fontWeight: 700,
            color: 'primary.main',
            bgcolor: (t) => alpha(t.palette.primary.main, 0.12),
          }}
        >
          {step}
        </Box>
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography
            component="h2"
            sx={{ m: 0, fontSize: 14.5, fontWeight: 700, lineHeight: 1.3 }}
          >
            {title}
          </Typography>
          {hint && (
            <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>{hint}</Typography>
          )}
        </Box>
        {action}
      </Stack>
      {children}
    </PanelCard>
  );
}
