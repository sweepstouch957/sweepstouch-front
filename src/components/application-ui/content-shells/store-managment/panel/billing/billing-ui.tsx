'use client';

/**
 * Piezas que comparten las cuatro pestañas de Facturación (incluida QuickBooks): la
 * cabecera de tarjeta con su línea de ayuda debajo, el estilo de las tablas, el botón
 * de texto de las filas y el bloque plegable.
 */

import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import { alpha, Box, Collapse, Typography, type Theme } from '@mui/material';
import { useId, useState, type ReactNode } from 'react';
import { panelDivider } from '../../panel-kit';

/** Título de la tarjeta, qué es en una línea y, si hace falta, algo a la derecha. */
export function CardHead({
  title,
  badge,
  hint,
  action,
  tone,
  divider = true,
}: {
  title: string;
  /** Una píldora de estado pegada al título. */
  badge?: ReactNode;
  hint?: ReactNode;
  action?: ReactNode;
  /** `error` para la zona de cuidado. */
  tone?: 'error';
  divider?: boolean;
}) {
  return (
    <Box
      sx={{
        px: 2.25,
        py: 1.75,
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 1.25,
        borderBottom: divider ? (t: Theme) => `1px solid ${panelDivider(t)}` : 'none',
      }}
    >
      <Box sx={{ flex: '1 1 240px', minWidth: 0 }}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
          <Typography
            component="h2"
            sx={{ m: 0, fontSize: 14.5, fontWeight: 700, color: tone ? 'error.dark' : 'text.primary' }}
          >
            {title}
          </Typography>
          {badge}
        </Box>
        {hint && (
          <Typography sx={{ mt: 0.25, fontSize: 12.5, color: 'text.secondary', lineHeight: 1.5 }}>
            {hint}
          </Typography>
        )}
      </Box>
      {action}
    </Box>
  );
}

/** Tabla del diseño: encabezado en versalitas sobre fondo tenue y filas de 13px. */
export const tableSx = {
  '& th, & td': {
    px: 2.25,
    py: 1.4,
    fontSize: 13,
    borderBottomColor: (t: Theme) => panelDivider(t),
  },
  '& thead th': {
    py: 1.1,
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: '0.06em',
    textTransform: 'uppercase',
    whiteSpace: 'nowrap',
    color: 'text.secondary',
    bgcolor: (t: Theme) => alpha(t.palette.text.primary, 0.03),
  },
  '& tbody th': { fontWeight: 700 },
  '& tfoot th, & tfoot td': {
    fontWeight: 700,
    color: 'text.primary',
    bgcolor: (t: Theme) => alpha(t.palette.text.primary, 0.03),
  },
  '& > :last-child > tr:last-child > *': { borderBottom: 0 },
  '& .num': { textAlign: 'right', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' },
  '& .soft': { color: 'text.secondary' },
} as const;

/** Acción de una fila: texto que dice lo que hace, no un icono que hay que adivinar. */
export const rowActionSx = {
  minWidth: 0,
  minHeight: 30,
  px: 1,
  borderRadius: '8px',
  fontSize: 12.5,
  fontWeight: 600,
  textTransform: 'none',
  whiteSpace: 'nowrap',
} as const;

/**
 * Las tablas largas arrancan con 10 filas y crecen con «Ver más»: una tienda con 300
 * facturas no son 300 filas de scroll.
 */
export function useShowMore<T>(rows: T[], step = 10) {
  const [count, setCount] = useState(step);
  return {
    visible: rows.slice(0, count),
    hidden: Math.max(rows.length - count, 0),
    showMore: () => setCount((c) => c + step * 2),
  };
}

export function ShowMoreButton({ hidden, onClick }: { hidden: number; onClick: () => void }) {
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
        borderTop: (t: Theme) => `1px solid ${panelDivider(t)}`,
        bgcolor: 'transparent',
        color: 'primary.main',
        fontFamily: 'inherit',
        fontSize: 13,
        fontWeight: 700,
        cursor: 'pointer',
        '&:hover': { bgcolor: 'action.hover' },
        '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: -2 },
      }}
    >
      Ver más ({hidden} anteriores)
    </Box>
  );
}

/** Aviso corto dentro de una tarjeta. */
export const noteSx = { fontSize: 12.5, color: 'text.secondary', lineHeight: 1.5 } as const;

/** Las alertas del panel, a la medida del resto del texto. */
export const alertSx = { borderRadius: '12px', fontSize: 13, alignItems: 'center' } as const;

/**
 * Bloque plegable: lo que no se usa todos los días queda a un clic, sin alargar la
 * pantalla. Lo de adentro no se desmonta al plegar (un formulario no pierde lo escrito).
 */
export function Fold({
  title,
  hint,
  defaultOpen = false,
  forceOpen = false,
  children,
}: {
  title: string;
  hint?: ReactNode;
  defaultOpen?: boolean;
  /** Abierto sí o sí (hay un error adentro que no puede quedar escondido). */
  forceOpen?: boolean;
  children: ReactNode;
}) {
  const [picked, setPicked] = useState(defaultOpen);
  const open = picked || forceOpen;
  const bodyId = useId();

  return (
    <Box>
      <Box
        component="button"
        type="button"
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={() => setPicked(!open)}
        sx={{
          width: '100%',
          px: 2.25,
          py: 1.5,
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          border: 0,
          bgcolor: 'transparent',
          color: 'text.primary',
          fontFamily: 'inherit',
          textAlign: 'left',
          cursor: 'pointer',
          '&:hover': { bgcolor: 'action.hover' },
          '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: -2 },
        }}
      >
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography sx={{ fontSize: 13.5, fontWeight: 700 }}>{title}</Typography>
          {hint && <Typography sx={{ mt: 0.25, ...noteSx }}>{hint}</Typography>}
        </Box>
        <ExpandMoreRoundedIcon
          fontSize="small"
          sx={{
            color: 'text.secondary',
            transform: open ? 'rotate(180deg)' : 'none',
            transition: 'transform .18s',
            '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
          }}
        />
      </Box>
      <Collapse in={open}>
        <Box id={bodyId}>{children}</Box>
      </Collapse>
    </Box>
  );
}
