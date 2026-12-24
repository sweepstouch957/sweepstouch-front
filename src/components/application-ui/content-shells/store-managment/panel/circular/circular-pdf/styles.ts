/** Lista con filas separadas por línea (historial). */
export const listSx = {
  borderRadius: 2,
  border: '1px solid',
  borderColor: 'divider',
  overflow: 'hidden',
} as const;

/** Botón "Ver todos / Ver menos" al pie de una lista. */
export const listFooterSx = {
  borderTop: '1px solid',
  borderColor: 'divider',
  borderRadius: 0,
  py: 1,
} as const;
