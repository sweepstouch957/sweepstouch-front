import { alpha, type Theme } from '@mui/material';

/**
 * Tabla del diseño dentro de una tarjeta: encabezado chico en versalitas sobre un
 * fondo apenas marcado, filas de 13px separadas por una línea fina y sin línea al final.
 */
export const panelTableSx = {
  '& .MuiTableCell-root': {
    px: 2.25,
    py: 1.25,
    fontSize: 13,
    borderBottomColor: (t: Theme) => alpha(t.palette.text.primary, 0.06),
  },
  '& .MuiTableCell-head': {
    py: 1,
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: '0.06em',
    textTransform: 'uppercase',
    color: 'text.secondary',
    bgcolor: (t: Theme) => alpha(t.palette.text.primary, 0.025),
  },
  '& .MuiTableBody-root .MuiTableRow-root:last-of-type .MuiTableCell-root': { borderBottom: 0 },
} as const;
