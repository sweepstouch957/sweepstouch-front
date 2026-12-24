'use client';

import { PANEL } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { Typography } from '@mui/material';
import type { ReactNode } from 'react';

/** El título de cada paso (1, 2, 3): la pantalla se lee de arriba abajo, en orden. */
export function StepTitle({ step, children }: { step: number; children: ReactNode }) {
  return (
    <Typography
      component="h2"
      sx={{ m: 0, fontSize: 14, fontWeight: 700, lineHeight: 1.4 }}
    >
      <Typography
        component="span"
        sx={{ mr: 0.75, fontSize: 'inherit', fontWeight: 'inherit', color: 'primary.main' }}
      >
        {step}.
      </Typography>
      {children}
    </Typography>
  );
}

/** En el teléfono los diálogos usan casi todo el ancho: con el margen de fábrica no cabe un formulario. */
export const dialogPaperSx = {
  m: { xs: 1.5, sm: 4 },
  width: { xs: 'calc(100% - 24px)', sm: '100%' },
  maxHeight: { xs: 'calc(100% - 24px)', sm: 'calc(100% - 64px)' },
  borderRadius: `${PANEL.radiusCard}px`,
  backgroundImage: 'none',
} as const;

export const dialogTitleSx = { fontSize: 16, fontWeight: 700, lineHeight: 1.3 } as const;
