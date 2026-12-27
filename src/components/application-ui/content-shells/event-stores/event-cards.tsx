'use client';

import { panelDivider } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { Box, Typography, type Theme } from '@mui/material';
import { eventDates, lastRegistration } from './constants';
import {
  EventActions,
  EventParticipants,
  EventStoreInfo,
  EventTitle,
  secondLineSx,
  type EventRowsProps,
} from './event-row-parts';

/** La lista en el teléfono: una tarjeta por evento, sin tabla que arrastrar de lado. */
export default function EventCards({ rows, ...actions }: EventRowsProps) {
  return (
    <Box
      component="ul"
      sx={{ listStyle: 'none', m: 0, p: 0 }}
    >
      {rows.map((row) => (
        <Box
          component="li"
          key={row.store._id}
          sx={{
            px: 2,
            py: 1.75,
            display: 'flex',
            flexDirection: 'column',
            gap: 1.25,
            borderBottom: (t: Theme) => `1px solid ${panelDivider(t)}`,
            '&:last-of-type': { borderBottom: 0 },
          }}
        >
          <EventTitle row={row} />
          <EventStoreInfo row={row} />
          <Box>
            <EventParticipants row={row} />
          </Box>
          <Box>
            <Typography sx={secondLineSx}>{eventDates(row)}</Typography>
            <Typography sx={secondLineSx}>
              Último registro: {lastRegistration(row.lastRegisteredAt)}
            </Typography>
          </Box>
          <EventActions
            row={row}
            {...actions}
          />
        </Box>
      ))}
    </Box>
  );
}
