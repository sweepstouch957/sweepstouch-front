'use client';

import * as React from 'react';
import { alpha, Box, Button, CircularProgress, Typography } from '@mui/material';
import { kitButton } from '../../panel-kit';
import type { ActionDef } from './kiosk-constants';

/** Estilo común de las dos tablas de la sección (tablets e inventario). */
export const tableSx = {
  width: '100%',
  borderCollapse: 'separate',
  borderSpacing: 0,
  '& th, & td': {
    px: 2.25,
    py: 1.4,
    textAlign: 'left',
    fontSize: 13.5,
    borderBottom: '1px solid',
    borderColor: 'divider',
  },
  '& thead th': {
    py: 1.1,
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: '0.06em',
    textTransform: 'uppercase',
    color: 'text.secondary',
    whiteSpace: 'nowrap',
    bgcolor: (t: any) => alpha(t.palette.text.primary, 0.025),
  },
  '& tbody tr:last-of-type > *': { borderBottom: 0 },
  '& tfoot > tr > *': {
    borderBottom: 0,
    borderTop: '1px solid',
    borderColor: 'divider',
    fontWeight: 700,
    bgcolor: (t: any) => alpha(t.palette.text.primary, 0.025),
  },
  '& .num': { textAlign: 'right', fontVariantNumeric: 'tabular-nums' },
} as const;

/** Botón de una orden a la tablet: el nombre de la orden y, mientras sale, un giro. */
export function ActionButton({
  def,
  loading,
  disabled,
  onClick,
  fullWidth = false,
}: {
  def: ActionDef;
  loading: boolean;
  disabled: boolean;
  onClick: () => void;
  fullWidth?: boolean;
}) {
  return (
    <Button
      onClick={onClick}
      disabled={disabled}
      fullWidth={fullWidth}
      startIcon={
        loading ? (
          <CircularProgress
            size={14}
            color="inherit"
          />
        ) : undefined
      }
      sx={{
        ...kitButton.outline,
        whiteSpace: 'normal',
        lineHeight: 1.25,
        ...(def.danger && {
          color: 'error.main',
          borderColor: (t: any) => alpha(t.palette.error.main, 0.4),
          bgcolor: (t: any) => alpha(t.palette.error.main, 0.06),
          '&:hover': {
            borderColor: 'error.main',
            bgcolor: (t: any) => alpha(t.palette.error.main, 0.1),
          },
        }),
      }}
    >
      {def.label}
    </Button>
  );
}

/** Fila que pliega un bloque secundario: el nombre a la izquierda, Mostrar/Ocultar a la derecha. */
export function ToggleRow({
  label,
  open,
  onToggle,
  count,
}: {
  label: string;
  open: boolean;
  onToggle: () => void;
  /** Cuántas cosas hay adentro, si sirve saberlo antes de abrir. */
  count?: number;
}) {
  return (
    <Box
      component="button"
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      sx={{
        width: '100%',
        minHeight: 40,
        p: 0,
        border: 0,
        bgcolor: 'transparent',
        fontFamily: 'inherit',
        color: 'text.primary',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 1,
        textAlign: 'left',
        '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 },
      }}
    >
      <Typography
        component="span"
        sx={{ fontSize: 13.5, fontWeight: 700 }}
      >
        {label}
        {count ? ` (${count})` : ''}
      </Typography>
      <Typography
        component="span"
        sx={{ fontSize: 12.5, fontWeight: 700, color: 'primary.main' }}
      >
        {open ? 'Ocultar' : 'Mostrar'}
      </Typography>
    </Box>
  );
}
