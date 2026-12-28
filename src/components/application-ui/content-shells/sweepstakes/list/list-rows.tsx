'use client';

import type { Sweepstakes } from '@/services/sweepstakes.service';
import { Box, Table, TableBody, TableCell, TableHead, TableRow, Typography, type Theme } from '@mui/material';
import { panelDivider } from '../../store-managment/panel-kit';
import { tableSx } from '../../store-managment/panel/billing/billing-ui';
import { StepsProgress, SweepstakeActions, SweepstakeName, SweepstakeStatus } from './row-parts';

const num = (n?: number) => (n ?? 0).toLocaleString('en-US');

export function SweepstakesTable({ rows }: { rows: Sweepstakes[] }) {
  return (
    <Box sx={{ overflowX: 'auto' }}>
      <Table sx={{ ...tableSx, minWidth: 780 }}>
        <TableHead>
          <TableRow>
            <TableCell>Sorteo</TableCell>
            <TableCell>Estado</TableCell>
            <TableCell className="num">Participantes</TableCell>
            <TableCell className="num">Tiendas</TableCell>
            <TableCell>Preparación</TableCell>
            <TableCell className="num">Acciones</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((item) => (
            <TableRow
              key={item.id}
              hover
            >
              <TableCell sx={{ minWidth: 260 }}>
                <SweepstakeName item={item} />
              </TableCell>
              <TableCell>
                <SweepstakeStatus item={item} />
              </TableCell>
              <TableCell className="num">{num(item.participants)}</TableCell>
              <TableCell className="num">{num(item.stores)}</TableCell>
              <TableCell>
                <StepsProgress item={item} />
              </TableCell>
              <TableCell>
                <SweepstakeActions item={item} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Box>
  );
}

/** En el teléfono, una tarjeta por sorteo: sin tabla que arrastrar de lado. */
export function SweepstakeCards({ rows }: { rows: Sweepstakes[] }) {
  return (
    <Box
      component="ul"
      sx={{ listStyle: 'none', m: 0, p: 0 }}
    >
      {rows.map((item) => (
        <Box
          component="li"
          key={item.id}
          sx={{
            px: 2,
            py: 1.75,
            display: 'grid',
            gap: 1,
            borderBottom: (t: Theme) => `1px solid ${panelDivider(t)}`,
            '&:last-of-type': { borderBottom: 0 },
          }}
        >
          <SweepstakeName item={item} />
          <SweepstakeStatus item={item} />
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography sx={{ flex: 1, fontSize: 12.5, color: 'text.secondary' }}>
              {num(item.participants)} participantes · {num(item.stores)}{' '}
              {item.stores === 1 ? 'tienda' : 'tiendas'}
            </Typography>
            <SweepstakeActions item={item} />
          </Box>
        </Box>
      ))}
    </Box>
  );
}
