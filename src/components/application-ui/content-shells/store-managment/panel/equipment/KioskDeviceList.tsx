'use client';

import { alpha, Box, Typography, useTheme } from '@mui/material';
import type { KioskDevice } from '@/services/kiosk.service';
import { DEVICE_FILTERS, type DeviceFilter } from './kiosk-constants';
import { DeviceListItem } from './kiosk-parts';

/** Filtro por conexión + lista de tablets. En móvil la lista va en horizontal. */
export function KioskDeviceList({
  devices,
  selectedId,
  filter,
  isMobile,
  onFilterChange,
  onSelect,
}: {
  devices: KioskDevice[];
  selectedId: string | null;
  filter: DeviceFilter;
  isMobile: boolean;
  onFilterChange: (filter: DeviceFilter) => void;
  onSelect: (identifier: string) => void;
}) {
  const theme = useTheme();
  const activeColor: Record<DeviceFilter, string> = {
    all: theme.palette.text.primary,
    online: theme.palette.success.main,
    offline: theme.palette.text.secondary,
  };

  return (
    <Box sx={{ width: isMobile ? '100%' : 220, flexShrink: 0 }}>
      <Box sx={{
        display: 'flex', p: 0.5, mb: 1.25,
        borderRadius: 2, border: `1px solid ${theme.palette.divider}`,
        background: alpha(theme.palette.text.primary, 0.025),
      }}>
        {DEVICE_FILTERS.map((f) => (
          <Box
            key={f.value}
            component="button"
            onClick={() => onFilterChange(f.value)}
            aria-pressed={filter === f.value}
            sx={{
              all: 'unset', flex: 1, textAlign: 'center',
              py: 0.45, borderRadius: 1.5,
              cursor: 'pointer', fontSize: '0.65rem', fontWeight: 700,
              transition: 'all 0.15s',
              background: filter === f.value ? alpha(theme.palette.text.primary, 0.07) : 'transparent',
              color: filter === f.value ? activeColor[f.value] : theme.palette.text.disabled,
              '&:focus-visible': { outline: `2px solid ${theme.palette.primary.main}`, outlineOffset: 1 },
            }}
          >
            {f.label}
          </Box>
        ))}
      </Box>

      <Box sx={{
        display: 'flex',
        flexDirection: isMobile ? 'row' : 'column',
        gap: 0.75,
        overflowX: isMobile ? 'auto' : 'visible',
        overflowY: isMobile ? 'hidden' : 'auto',
        maxHeight: isMobile ? 'auto' : 540,
        pb: isMobile ? 1 : 0,
      }}>
        {devices.map((d) => (
          <Box key={d.identifier}
sx={{ minWidth: isMobile ? 175 : 'auto', flexShrink: isMobile ? 0 : 1 }}>
            <DeviceListItem
              device={d}
              selected={selectedId === d.identifier}
              onClick={() => onSelect(d.identifier)}
            />
          </Box>
        ))}
        {devices.length === 0 && (
          <Typography sx={{ fontSize: '0.7rem', color: theme.palette.text.disabled, py: 3, textAlign: 'center' }}>
            Ninguna tablet en este filtro
          </Typography>
        )}
      </Box>
    </Box>
  );
}
