'use client';

import { TablePagination } from '@mui/material';
import { useState } from 'react';

export const PAGE_SIZE = 25;

/** Página actual de una lista ya cargada (el backend la entrega completa). */
export function usePagedRows<T>(rows: T[]) {
  const [page, setPage] = useState(0);
  const lastPage = Math.max(0, Math.ceil(rows.length / PAGE_SIZE) - 1);
  const current = Math.min(page, lastPage);
  const offset = current * PAGE_SIZE;
  return { page: current, setPage, offset, visible: rows.slice(offset, offset + PAGE_SIZE) };
}

/** Paginador: sólo aparece cuando la lista no cabe en una página. */
export const Pager = ({
  count,
  page,
  onChange,
}: {
  count: number;
  page: number;
  onChange: (page: number) => void;
}) =>
  count > PAGE_SIZE ? (
    <TablePagination
      component="div"
      count={count}
      page={page}
      onPageChange={(_, next) => onChange(next)}
      rowsPerPage={PAGE_SIZE}
      rowsPerPageOptions={[PAGE_SIZE]}
      labelDisplayedRows={({ from, to, count: total }) => `${from}–${to} de ${total}`}
    />
  ) : null;
