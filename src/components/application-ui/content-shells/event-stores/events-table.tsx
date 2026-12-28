'use client';

import { tableSx } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';
import { eventDates, lastRegistration } from './constants';
import {
  EventActions,
  EventParticipants,
  EventStoreInfo,
  EventTitle,
  type EventRowsProps,
} from './event-row-parts';

/** La lista en pantallas anchas: una fila por evento. */
export default function EventsTable({ rows, ...actions }: EventRowsProps) {
  return (
    <TableContainer>
      <Table
        sx={{
          minWidth: 1000,
          ...tableSx,
          '& th, & td': { ...tableSx['& th, & td'], px: 1.25 },
          '& tbody td': { verticalAlign: 'top' },
          '& tr > :first-of-type': { pl: 2.25 },
        }}
      >
        <TableHead>
          <TableRow>
            <TableCell>Sorteo</TableCell>
            <TableCell>Tienda del evento</TableCell>
            <TableCell>Fechas</TableCell>
            <TableCell>Participantes</TableCell>
            <TableCell>Último registro</TableCell>
            <TableCell>Acciones</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row) => (
            <TableRow
              key={row.store._id}
              hover
            >
              <TableCell sx={{ width: '19%' }}>
                <EventTitle row={row} />
              </TableCell>
              <TableCell sx={{ width: '19%' }}>
                <EventStoreInfo row={row} />
              </TableCell>
              <TableCell sx={{ minWidth: 120 }}>{eventDates(row)}</TableCell>
              <TableCell sx={{ minWidth: 170 }}>
                <EventParticipants row={row} />
              </TableCell>
              <TableCell sx={{ minWidth: 110 }}>{lastRegistration(row.lastRegisteredAt)}</TableCell>
              <TableCell sx={{ width: 330 }}>
                <EventActions
                  row={row}
                  {...actions}
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
