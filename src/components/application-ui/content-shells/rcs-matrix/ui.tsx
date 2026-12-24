'use client';

/** Piezas chicas que comparten las partes de la Matriz y que el kit no trae. */

import SearchRounded from '@mui/icons-material/SearchRounded';
import {
  alpha,
  Box,
  IconButton,
  InputBase,
  Tooltip,
  Typography,
  type SxProps,
  type Theme,
} from '@mui/material';
import React from 'react';

/** Botón de texto, sin borde: para lo secundario dentro de una tarjeta. */
export const quietButtonSx = {
  minWidth: 0,
  px: 1,
  fontSize: 12.5,
  fontWeight: 600,
  textTransform: 'none',
  whiteSpace: 'nowrap',
} as const;

/** Buscador del diseño 3.0: 40px, radio 12 y lupa a la izquierda. */
export function SearchField({
  value,
  onChange,
  placeholder,
  ariaLabel,
  sx,
}: {
  value: string;
  onChange: (next: string) => void;
  placeholder: string;
  ariaLabel: string;
  sx?: SxProps<Theme>;
}) {
  return (
    <InputBase
      type="search"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      inputProps={{ 'aria-label': ariaLabel }}
      startAdornment={<SearchRounded sx={{ fontSize: 18, color: 'text.disabled', mr: 0.75 }} />}
      sx={{
        height: 40,
        px: 1.5,
        borderRadius: '12px',
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: 'background.paper',
        fontSize: 13.5,
        '&.Mui-focused': { borderColor: 'primary.main' },
        ...sx,
      }}
    />
  );
}

/** Nombre del control, a la vista: nadie tiene que adivinar qué filtra. */
export function ControlLabel({ children }: { children: React.ReactNode }) {
  return (
    <Typography sx={{ fontSize: 12, fontWeight: 600, color: 'text.secondary', whiteSpace: 'nowrap' }}>
      {children}
    </Typography>
  );
}

/** Aviso dentro de la página, con los mismos tonos que la píldora de estado del kit. */
export function Notice({
  tone,
  children,
  action,
}: {
  tone: 'info' | 'warning' | 'error';
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <Box
      role={tone === 'error' ? 'alert' : 'status'}
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 1.25,
        px: 2,
        py: 1.25,
        borderRadius: '14px',
        fontSize: 13,
        bgcolor: (t) => alpha(t.palette[tone].main, 0.1),
        color: `${tone}.dark`,
      }}
    >
      <Box sx={{ flex: '1 1 240px', minWidth: 0 }}>{children}</Box>
      {action}
    </Box>
  );
}

/** Círculo con la inicial de la persona. */
export function Initial({ name, size = 36 }: { name: string; size?: number }) {
  return (
    <Box
      aria-hidden
      sx={{
        width: size,
        height: size,
        flexShrink: 0,
        borderRadius: '50%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontWeight: 700,
        fontSize: size * 0.38,
        bgcolor: 'action.hover',
        color: 'text.secondary',
      }}
    >
      {(name || '#').trim().charAt(0).toUpperCase()}
    </Box>
  );
}

/** Botón de sólo icono: siempre con su explicación al pasar el cursor y para lectores de pantalla. */
export function IconAction({
  label,
  children,
  color,
  ...rest
}: {
  /** Qué hace, en una frase corta. */
  label: string;
  children: React.ReactNode;
  /** Color del icono (por ejemplo el verde de WhatsApp). */
  color?: string;
  onClick?: (e: React.MouseEvent) => void;
  href?: string;
  target?: string;
  rel?: string;
  disabled?: boolean;
}) {
  const button = (
    <IconButton
      size="small"
      aria-label={label}
      {...rest}
      sx={{
        width: 34,
        height: 34,
        borderRadius: '10px',
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: 'background.paper',
        color: color ?? 'text.secondary',
        '&:hover': { bgcolor: 'action.hover' },
      }}
    >
      {children}
    </IconButton>
  );
  // Un botón apagado no dispara eventos: el span mantiene vivo el tooltip.
  return <Tooltip title={label}>{rest.disabled ? <span>{button}</span> : button}</Tooltip>;
}
