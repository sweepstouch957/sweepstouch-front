'use client';

import * as React from 'react';
import { alpha, Box, Chip, Collapse, Stack, Typography, useTheme } from '@mui/material';
import { ExpandMore, GroupWork } from '@mui/icons-material';
import type { DeviceActionName } from '@/services/kiosk.service';
import { tint } from '@/theme/semantic';
import { GROUP_ACTIONS, type ActionDef } from './kiosk-constants';
import { ActionPill } from './kiosk-parts';

/** Órdenes para todas las tablets de la tienda. Presentacional: el shell las ejecuta. */
export function FleetActionsBar({
  deviceCount,
  loadingAction,
  onAction,
}: {
  deviceCount: number;
  loadingAction: DeviceActionName | null;
  onAction: (def: ActionDef) => void;
}) {
  const t = useTheme();
  const [open, setOpen] = React.useState(false);

  return (
    <Box sx={{ borderRadius: 2.5, border: `1px solid ${t.palette.divider}`, overflow: 'hidden', mb: 2 }}>
      <Box
        component="button"
        onClick={() => setOpen((p) => !p)}
        aria-expanded={open}
        sx={{
          all: 'unset', width: '100%', boxSizing: 'border-box',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          px: 1.75, py: 1.25, cursor: 'pointer',
          background: tint(t, 'primary', 0.05),
          transition: 'background 0.15s',
          '&:hover': { background: tint(t, 'primary', 0.09) },
          '&:focus-visible': { outline: `2px solid ${t.palette.primary.main}`, outlineOffset: -2 },
        }}
      >
        <Stack direction="row"
alignItems="center"
spacing={1}>
          <GroupWork sx={{ fontSize: 15, color: 'primary.main' }} />
          <Typography sx={{ fontSize: '0.62rem', fontWeight: 700, color: 'primary.main', letterSpacing: '0.08em' }}>
            ACCIONES EN GRUPO
          </Typography>
          <Chip
            label={`${deviceCount} tablet${deviceCount === 1 ? '' : 's'}`}
            size="small"
            sx={{ height: 16, fontSize: '0.56rem', fontWeight: 700, bgcolor: tint(t, 'primary', 0.12), color: 'primary.main', '& .MuiChip-label': { px: 0.65 } }}
          />
        </Stack>
        <ExpandMore sx={{ fontSize: 17, color: t.palette.text.disabled, transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
      </Box>

      <Collapse in={open}>
        <Box sx={{ px: 1.75, pb: 1.5, pt: 1.25, background: alpha(t.palette.common.black, t.palette.mode === 'dark' ? 0.2 : 0.03), borderTop: `1px solid ${t.palette.divider}` }}>
          <Typography sx={{ fontSize: '0.58rem', color: t.palette.text.secondary, mb: 1, letterSpacing: '0.06em' }}>
            Se aplicará a todas las tablets de esta tienda
          </Typography>
          <Stack direction="row"
flexWrap="wrap"
gap={0.75}>
            {GROUP_ACTIONS.map((a) => (
              <ActionPill
                key={a.action}
def={a}
                loading={loadingAction === a.action}
                disabled={loadingAction !== null}
                onClick={() => onAction(a)}
              />
            ))}
          </Stack>
        </Box>
      </Collapse>
    </Box>
  );
}
