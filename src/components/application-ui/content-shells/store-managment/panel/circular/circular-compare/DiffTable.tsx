'use client';

import { Box, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import { memo } from 'react';
import { designTable, numCell } from '../customers/table-style';
import { type DiffRow } from '../domain/circulars';
import { MAX_ROWS } from './utils';

/** Productos de un grupo del comparativo (hasta MAX_ROWS). */
function DiffTable({ rows }: { rows: DiffRow[] }) {
  return (
    <>
      <Box
        sx={{
          overflowX: 'auto',
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: '14px',
        }}
      >
        <Table
          size="small"
          sx={designTable}
        >
          <TableHead>
            <TableRow>
              <TableCell>Producto</TableCell>
              <TableCell sx={numCell}>Hoy</TableCell>
              <TableCell sx={numCell}>Después</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.slice(0, MAX_ROWS).map((r, i) => (
              <TableRow key={`${r.name}-${i}`}>
                <TableCell>{r.name}</TableCell>
                <TableCell sx={{ ...numCell, color: 'text.secondary' }}>{r.from || '—'}</TableCell>
                <TableCell sx={{ ...numCell, fontWeight: 700 }}>{r.to || '—'}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Box>
      {rows.length > MAX_ROWS && (
        <Typography sx={{ mt: 1, fontSize: 12.5, color: 'text.secondary' }}>
          Se muestran {MAX_ROWS} de {rows.length}. Los demás están arriba, en los productos que
          salen.
        </Typography>
      )}
    </>
  );
}

export default memo(DiffTable);
