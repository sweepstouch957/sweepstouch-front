/**
 * Tablas de la sección: encabezado chico en versalitas, celdas de 13px y sin la
 * línea de la última fila (la tarjeta ya cierra con su borde).
 */
export const kitTableSx = {
  '& .MuiTableCell-root': {
    fontSize: 13,
    px: 2,
    py: 1.25,
    borderBottomColor: 'divider',
  },
  '& .MuiTableCell-head': {
    py: 1,
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: '0.06em',
    textTransform: 'uppercase',
    whiteSpace: 'nowrap',
    color: 'text.secondary',
    bgcolor: 'action.hover',
  },
  '& .MuiTableBody-root .MuiTableRow-root:last-of-type .MuiTableCell-root': { borderBottom: 0 },
} as const;

/** Paginación con la misma letra que la tabla. */
export const kitPaginationSx = {
  borderTop: '1px solid',
  borderColor: 'divider',
  '& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows, & .MuiTablePagination-select': {
    fontSize: 12.5,
  },
} as const;

/** Campo de búsqueda de las tarjetas: 40px de alto, como los botones del kit. */
export const kitSearchSx = {
  '& .MuiOutlinedInput-root': { height: 40, borderRadius: '12px', fontSize: 13.5 },
} as const;

/** Línea de apoyo bajo un título o al pie de una tarjeta. */
export const kitHintSx = { fontSize: 12.5, color: 'text.secondary', lineHeight: 1.5 } as const;

/** Título de una tarjeta o de un bloque del detalle. */
export const kitTitleSx = { m: 0, fontSize: 14.5, fontWeight: 700 } as const;
