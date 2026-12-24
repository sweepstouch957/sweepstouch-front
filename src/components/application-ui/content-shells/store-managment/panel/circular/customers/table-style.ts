import { alpha, type SxProps, type Theme } from '@mui/material';

/**
 * Tabla del diseño: cabeceras chicas en versalitas sobre un fondo apenas teñido, filas de
 * 13.5px separadas por una línea fina y sin línea al final. Va en el `sx` del `<Table>`.
 */
export const designTable = {
  '& th, & td': {
    px: 2.25,
    py: 1.25,
    fontSize: 13.5,
    borderBottom: '1px solid',
    borderColor: 'divider',
  },
  '& thead th': {
    py: 1,
    fontSize: 11.5,
    fontWeight: 700,
    letterSpacing: '0.06em',
    textTransform: 'uppercase',
    whiteSpace: 'nowrap',
    color: 'text.secondary',
    bgcolor: (t: Theme) => alpha(t.palette.text.primary, 0.025),
  },
  '& tbody tr:last-child > *': { borderBottom: 0 },
} satisfies SxProps<Theme>;

/** Cifras alineadas a la derecha y con dígitos del mismo ancho. */
export const numCell = { textAlign: 'right', fontVariantNumeric: 'tabular-nums' } as const;
