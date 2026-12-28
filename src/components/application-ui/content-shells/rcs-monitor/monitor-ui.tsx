'use client';

/**
 * Piezas chicas que comparten las vistas del monitoreo: la tarjeta con título y
 * explicación, los renglones de lista, la barra de proporción y los estados de
 * carga, error y "sin datos".
 */
import {
  EmptyBlock,
  kitButton,
  PanelCard,
  panelDivider,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { CardHead } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import { alpha, Box, Button, Skeleton, type Theme } from '@mui/material';
import type { ReactNode } from 'react';
import { exportCsv } from './csv';

/** Tarjeta de una vista: título, una línea que dice qué se está viendo y el contenido. */
export function MonitorCard({
  title,
  hint,
  badge,
  action,
  children,
}: {
  title: string;
  hint?: ReactNode;
  badge?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <PanelCard
      aria-label={title}
      sx={{ minWidth: 0 }}
    >
      <CardHead
        title={title}
        hint={hint}
        badge={badge}
        action={action}
      />
      {children}
    </PanelCard>
  );
}

export const cardBodySx = { px: 2.25, py: 2 } as const;

/** Renglón de una lista dentro de una tarjeta, con su línea divisoria. */
export const listRowSx = {
  px: 2.25,
  py: 1.25,
  display: 'flex',
  alignItems: 'center',
  gap: 1.5,
  minWidth: 0,
  borderBottom: (t: Theme) => `1px solid ${panelDivider(t)}`,
  '&:last-child': { borderBottom: 0 },
} as const;

export const rowTitleSx = { fontSize: 13.5, fontWeight: 600 } as const;
export const rowMetaSx = { fontSize: 12, color: 'text.secondary', lineHeight: 1.5 } as const;

/** Círculo con la inicial o un icono, en el rosado de la marca. */
export const avatarSx = {
  width: 34,
  height: 34,
  flexShrink: 0,
  fontSize: 13,
  fontWeight: 700,
  color: 'primary.main',
  bgcolor: (t: Theme) => alpha(t.palette.primary.main, 0.1),
} as const;

/** Campo de texto del diseño 3.0 (alto 40, radio 12). */
export const inputSx = {
  height: 40,
  px: 1.75,
  borderRadius: '12px',
  border: '1px solid',
  borderColor: 'divider',
  fontSize: 13.5,
  '&.Mui-focused': { borderColor: 'primary.main' },
} as const;

/** Cuánto pesa este renglón frente al mayor de la lista. */
export function ShareBar({ value, max }: { value: number; max: number }) {
  const share = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <Box
      aria-hidden
      sx={{
        height: 6,
        borderRadius: 3,
        overflow: 'hidden',
        bgcolor: (t: Theme) => alpha(t.palette.primary.main, 0.1),
      }}
    >
      <Box sx={{ width: `${share}%`, height: '100%', borderRadius: 3, bgcolor: 'primary.main' }} />
    </Box>
  );
}

export function LoadingBlock({ height = 160 }: { height?: number }) {
  return (
    <Box sx={cardBodySx}>
      <Skeleton
        variant="rounded"
        height={height}
        aria-label="Cargando"
      />
    </Box>
  );
}

export function ErrorBlock() {
  return (
    <EmptyBlock
      title="No se pudo cargar"
      hint="Revisa tu conexión y vuelve a entrar en un momento."
    />
  );
}

/** Pide elegir una tienda en las vistas que sólo tienen sentido para una. */
export function PickStoreBlock({ what }: { what: string }) {
  return (
    <EmptyBlock
      title="Elige una tienda"
      hint={`Búscala arriba, en el campo «Tienda», para ver ${what}.`}
    />
  );
}

/** «Ver más» de las listas largas: arrancan con 10 renglones. */
export function ShowRestButton({ hidden, onClick }: { hidden: number; onClick: () => void }) {
  if (!hidden) return null;
  return (
    <Box
      component="button"
      type="button"
      onClick={onClick}
      sx={{
        width: '100%',
        py: 1.25,
        border: 0,
        bgcolor: 'transparent',
        color: 'primary.main',
        fontFamily: 'inherit',
        fontSize: 13,
        fontWeight: 700,
        cursor: 'pointer',
        '&:hover': { bgcolor: 'action.hover' },
        '&:focus-visible': {
          outline: '2px solid',
          outlineColor: 'primary.main',
          outlineOffset: -2,
        },
      }}
    >
      Ver más ({hidden} sin mostrar)
    </Box>
  );
}

/** Baja la lista que se está viendo como archivo para Excel. */
export function DownloadListButton({
  filename,
  rows,
}: {
  filename: string;
  rows: Record<string, unknown>[];
}) {
  if (!rows.length) return null;
  return (
    <Button
      onClick={() => exportCsv(filename, rows)}
      sx={kitButton.outline}
    >
      Descargar lista
    </Button>
  );
}
