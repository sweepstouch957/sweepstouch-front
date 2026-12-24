'use client';

import { panelDivider } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { rowActionSx } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import {
  money,
  num,
} from '@/components/application-ui/content-shells/store-managment/panel/sweepstakes/constants';
import { Box, Button, Typography, type Theme } from '@mui/material';
import { planLabel, registrations, type OptinRowsProps } from './constants';

const lineSx = { fontSize: 12.5, color: 'text.secondary', overflowWrap: 'anywhere' } as const;

/** La lista en el teléfono: una tarjeta por tienda, sin tabla que arrastrar de lado. */
export default function OptinCards({ rows, onOpenStore }: OptinRowsProps) {
  return (
    <Box
      component="ul"
      sx={{ listStyle: 'none', m: 0, p: 0 }}
    >
      {rows.map((row) => (
        <Box
          component="li"
          key={row.id}
          sx={{
            px: 2,
            py: 1.5,
            display: 'flex',
            flexDirection: 'column',
            gap: 0.5,
            borderBottom: (t: Theme) => `1px solid ${panelDivider(t)}`,
            '&:last-of-type': { borderBottom: 0 },
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1.5 }}>
            <Typography
              component="h3"
              sx={{ m: 0, flex: 1, minWidth: 0, fontSize: 14, fontWeight: 700, overflowWrap: 'anywhere' }}
            >
              {row.name}
            </Typography>
            <Typography
              sx={{ fontSize: 14, fontWeight: 700, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}
            >
              {money(row.cost)}
            </Typography>
          </Box>

          <Typography sx={lineSx}>
            {registrations(row.total)} · {num(row.sent)} con mensaje
            {row.total > 0 ? ` (${row.sentRate}%)` : ''} · {num(row.skipped)} sin mensaje
          </Typography>

          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1,
            }}
          >
            <Typography sx={lineSx}>{planLabel(row.type)}</Typography>
            <Button
              aria-label={`Ver la tienda ${row.name}`}
              onClick={() => onOpenStore(row.id)}
              sx={{ ...rowActionSx, mr: -1 }}
            >
              Ver tienda
            </Button>
          </Box>
        </Box>
      ))}
    </Box>
  );
}
