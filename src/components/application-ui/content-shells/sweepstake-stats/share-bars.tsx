'use client';

import { num } from '@/components/application-ui/content-shells/store-managment/panel/sweepstakes/constants';
import { alpha, Box, Stack, Typography } from '@mui/material';
import { percent } from './constants';

export type Share = { key: string; label: string; value: number; color: string };

/** Reparto de un total: cada parte con su nombre, su número, su porcentaje y una barra. */
export function ShareBars({ shares }: { shares: Share[] }) {
  const total = shares.reduce((sum, s) => sum + s.value, 0);

  return (
    <Stack
      component="ul"
      gap={1.75}
      sx={{ listStyle: 'none', m: 0, px: 2.25, py: 2 }}
    >
      {shares.map((share) => (
        <Box
          component="li"
          key={share.key}
        >
          <Stack
            direction="row"
            justifyContent="space-between"
            gap={1.5}
          >
            <Typography
              sx={{ fontSize: 13, minWidth: 0 }}
              title={share.label}
              noWrap
            >
              {share.label}
            </Typography>
            <Typography sx={{ fontSize: 13, whiteSpace: 'nowrap' }}>
              <b>{num(share.value)}</b> · {percent(share.value, total)}%
            </Typography>
          </Stack>
          <Box
            aria-hidden
            sx={{
              mt: 0.5,
              height: 8,
              borderRadius: 1,
              overflow: 'hidden',
              bgcolor: (t) => alpha(t.palette.text.primary, 0.05),
            }}
          >
            <Box
              sx={{
                height: '100%',
                borderRadius: 1,
                width: `${total > 0 ? (share.value / total) * 100 : 0}%`,
                bgcolor: share.color,
              }}
            />
          </Box>
        </Box>
      ))}
    </Stack>
  );
}
