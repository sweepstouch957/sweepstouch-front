'use client';

import { alpha, Box, Button } from '@mui/material';
import type { KioskDevice } from '@/services/kiosk.service';
import { EmptyBlock, kitButton, PanelCard, SectionHeader, Segmented, StatusPill } from '../../panel-kit';
import {
  batteryText, cajaLabel, DEVICE_FILTERS, isBatteryAlert, lastSeenLabel, screenText,
  type DeviceFilter,
} from './kiosk-constants';
import { tableSx } from './kiosk-parts';

/**
 * «Tablets de la tienda»: una fila por tablet con lo que importa de un vistazo.
 * Tocar una fila la elige y su pantalla se ve en el detalle.
 */
export function KioskDeviceTable({
  devices,
  selectedId,
  filter,
  onFilterChange,
  onSelect,
  onExport,
}: {
  devices: KioskDevice[];
  selectedId: string | null;
  filter: DeviceFilter;
  onFilterChange: (filter: DeviceFilter) => void;
  onSelect: (identifier: string) => void;
  /** Sin reporte de batería todavía no hay qué exportar. */
  onExport?: () => void;
}) {
  return (
    <PanelCard>
      <SectionHeader
        title="Tablets de la tienda"
        hint="Toca una fila para ver su pantalla."
        action={
          <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
            <Segmented<DeviceFilter>
              ariaLabel="Qué tablets ver"
              value={filter}
              onChange={onFilterChange}
              options={DEVICE_FILTERS}
            />
            <Button
              onClick={onExport}
              disabled={!onExport}
              sx={{ ...kitButton.outline, minHeight: 36 }}
            >
              Exportar
            </Button>
          </Box>
        }
      />

      {devices.length === 0 ? (
        <EmptyBlock
          title="Ninguna tablet en este filtro"
          hint="Cambia el filtro para ver las demás."
        />
      ) : (
        <Box sx={{ overflowX: 'auto' }}>
          <Box
            component="table"
            sx={{
              ...tableSx,
              // Cinco columnas en media pantalla: celdas justas y sin partir en dos líneas.
              '& th, & td': { ...tableSx['& th, & td'], px: 1.25, whiteSpace: 'nowrap' },
              '& tr > :first-of-type': { pl: 2.25 },
            }}
          >
            <thead>
              <tr>
                <th scope="col">Caja</th>
                <th scope="col">Estado</th>
                <th scope="col">Batería</th>
                <th scope="col">Pantalla</th>
                <th scope="col">Última conexión</th>
              </tr>
            </thead>
            <tbody>
              {devices.map((device) => {
                const selected = device.identifier === selectedId;
                const lowBattery = isBatteryAlert(device);
                return (
                  <Box
                    component="tr"
                    key={device.identifier}
                    onClick={() => onSelect(device.identifier)}
                    sx={{
                      cursor: 'pointer',
                      bgcolor: selected ? (t) => alpha(t.palette.primary.main, 0.07) : 'transparent',
                      '&:hover': {
                        bgcolor: (t) => alpha(t.palette.primary.main, selected ? 0.07 : 0.03),
                      },
                    }}
                  >
                    <th scope="row">
                      <Box
                        component="button"
                        type="button"
                        aria-pressed={selected}
                        title={device.name}
                        sx={{
                          p: 0,
                          border: 0,
                          bgcolor: 'transparent',
                          font: 'inherit',
                          fontWeight: 700,
                          color: selected ? 'primary.main' : 'text.primary',
                          cursor: 'pointer',
                          textAlign: 'left',
                          '&:focus-visible': {
                            outline: '2px solid',
                            outlineColor: 'primary.main',
                            outlineOffset: 2,
                          },
                        }}
                      >
                        {cajaLabel(device.name)}
                      </Box>
                    </th>
                    <td>
                      <StatusPill
                        label={device.online ? 'En línea' : 'Sin conexión'}
                        tone={device.online ? 'success' : 'error'}
                      />
                    </td>
                    <Box
                      component="td"
                      sx={{
                        color: lowBattery ? 'warning.dark' : device.online ? 'text.primary' : 'text.secondary',
                        fontWeight: lowBattery ? 700 : 400,
                      }}
                    >
                      {batteryText(device)}
                    </Box>
                    <Box
                      component="td"
                      sx={{ color: device.online ? 'text.primary' : 'text.secondary' }}
                    >
                      {screenText(device)}
                    </Box>
                    <Box
                      component="td"
                      sx={{ color: 'text.secondary', whiteSpace: 'nowrap' }}
                    >
                      {lastSeenLabel(device.lastSeen)}
                    </Box>
                  </Box>
                );
              })}
            </tbody>
          </Box>
        </Box>
      )}
    </PanelCard>
  );
}
