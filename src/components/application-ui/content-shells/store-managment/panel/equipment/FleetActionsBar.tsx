'use client';

import { Box, Collapse, Typography } from '@mui/material';
import type { DeviceActionName } from '@/services/kiosk.service';
import { PanelCard } from '../../panel-kit';
import { GROUP_ACTIONS, type ActionDef } from './kiosk-constants';
import { ActionButton } from './kiosk-parts';

/**
 * «Acciones para todas»: órdenes para todas las tablets de la tienda. Lo abre
 * el botón de la cabecera. Presentacional: el shell confirma y ejecuta.
 */
export function FleetActionsBar({
  open,
  deviceCount,
  loadingAction,
  onAction,
}: {
  open: boolean;
  deviceCount: number;
  loadingAction: DeviceActionName | null;
  onAction: (def: ActionDef) => void;
}) {
  return (
    <Collapse
      in={open}
      unmountOnExit
    >
      <PanelCard
        aria-label="Acciones para todas"
        sx={{
          px: 2.25,
          py: 1.75,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 1.25,
        }}
      >
        <Typography sx={{ flex: '1 1 220px', minWidth: 0, fontSize: 13.5, color: 'text.secondary' }}>
          <Box
            component="span"
            sx={{ fontWeight: 700, color: 'text.primary' }}
          >
            {deviceCount === 1 ? 'Se aplica a la única tablet.' : `Se aplica a las ${deviceCount} tablets.`}
          </Box>{' '}
          Al terminar verás cuántas respondieron.
        </Typography>
        {GROUP_ACTIONS.map((action) => (
          <ActionButton
            key={action.action}
            def={action}
            loading={loadingAction === action.action}
            disabled={loadingAction !== null}
            onClick={() => onAction(action)}
          />
        ))}
      </PanelCard>
    </Collapse>
  );
}
