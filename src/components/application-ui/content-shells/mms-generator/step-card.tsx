'use client';

import { CardHead } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import {
  PanelCard,
  panelDivider,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { Box, type Theme } from '@mui/material';
import type { ReactNode } from 'react';
import type { StepNumber } from './types';

/**
 * La tarjeta de un paso. Los pasos que no se están viendo siguen montados (sólo se
 * ocultan): así no se pierde el archivo elegido ni lo que se estaba generando.
 */
export function StepCard({
  number,
  title,
  hint,
  badge,
  active,
  children,
}: {
  number: StepNumber;
  title: string;
  hint: string;
  badge?: ReactNode;
  active: boolean;
  children: ReactNode;
}) {
  return (
    <PanelCard
      aria-label={`Paso ${number}: ${title}`}
      sx={{ display: active ? 'block' : 'none' }}
    >
      <CardHead
        title={`${number}. ${title}`}
        badge={badge}
        hint={hint}
      />
      {children}
    </PanelCard>
  );
}

export function StepBody({ children }: { children: ReactNode }) {
  return (
    <Box sx={{ px: 2.25, py: 2, display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
      {children}
    </Box>
  );
}

/** Los botones del paso: lo secundario a la izquierda y «seguir» a la derecha. */
export function StepFooter({ children }: { children: ReactNode }) {
  return (
    <Box
      sx={{
        px: 2.25,
        py: 1.5,
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 1,
        borderTop: (t: Theme) => `1px solid ${panelDivider(t)}`,
      }}
    >
      {children}
    </Box>
  );
}

/** Empuja lo que sigue hacia la derecha de la fila de botones. */
export const footerEndSx = { ml: { sm: 'auto' } } as const;
