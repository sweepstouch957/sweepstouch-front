'use client';

import { TablePagination } from '@mui/material';

type Props = {
  count: number;
  page: number;
  limit: number;
  sizes: number[];
  onPage: (page: number) => void;
  onLimit: (limit: number) => void;
};

/** Paso de página en español. Cambiar cuántas filas se ven vuelve a la primera página. */
export function ListPages({ count, page, limit, sizes, onPage, onLimit }: Props) {
  if (count === 0) return null;
  return (
    <TablePagination
      component="div"
      count={count}
      page={page}
      rowsPerPage={limit}
      rowsPerPageOptions={sizes}
      onPageChange={(_, next) => onPage(next)}
      onRowsPerPageChange={(e) => {
        onLimit(parseInt(e.target.value, 10));
        onPage(0);
      }}
      labelRowsPerPage="Filas"
      labelDisplayedRows={({ from, to, count: all }) =>
        `${from}–${to} de ${all.toLocaleString('en-US')}`
      }
      getItemAriaLabel={(type) => (type === 'next' ? 'Página siguiente' : 'Página anterior')}
      sx={{ borderTop: '1px solid', borderColor: 'divider' }}
    />
  );
}
