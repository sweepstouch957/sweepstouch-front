'use client';

import { StatusPill } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { RecaptureRow } from '@/services/recapture.service';
import { Autocomplete, Box, MenuItem, TextField, Typography } from '@mui/material';
import { matchesStore, numbersOf, RADII_MI } from './recapture-model';
import { StepTitle } from './recapture-ui';

type Props = {
  rows: RecaptureRow[];
  selected: RecaptureRow;
  radiusMi: number;
  onSelect: (storeId: string) => void;
  onRadiusChange: (miles: number) => void;
};

/** Una tienda inactiva dentro de la lista: cuántos números tiene y si hay a dónde mandarlos. */
function StoreOption({ row }: { row: RecaptureRow }) {
  const nearby = row.nearby.length;
  return (
    <Box sx={{ width: '100%', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 0.25 }}>
      <Typography sx={{ fontSize: 13.5, fontWeight: 700, overflowWrap: 'anywhere' }}>
        {row.store.name}
      </Typography>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 0.75 }}>
        <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
          {numbersOf(row.store.audience)} · código postal {row.store.zipCode || 'sin registrar'}
        </Typography>
        <StatusPill
          label={
            nearby
              ? `${nearby} ${nearby === 1 ? 'tienda cerca' : 'tiendas cerca'}`
              : 'Sin tienda cerca'
          }
          tone={nearby ? 'success' : 'neutral'}
          dot={false}
        />
        {row.campaigns.length > 0 && (
          <StatusPill
            label="Ya se le invitó"
            tone="info"
            dot={false}
          />
        )}
      </Box>
    </Box>
  );
}

/** Paso 1: de qué tienda inactiva son los números, y hasta qué distancia buscarles tienda. */
export default function StorePicker({ rows, selected, radiusMi, onSelect, onRadiusChange }: Props) {
  return (
    <Box sx={{ px: 2.25, py: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
      <StepTitle step={1}>¿De qué tienda inactiva son los números?</StepTitle>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5 }}>
        <Autocomplete
          options={rows}
          value={selected}
          onChange={(_, row) => row && onSelect(row.store.id)}
          disableClearable
          getOptionLabel={(row) => row.store.name}
          isOptionEqualToValue={(a, b) => a.store.id === b.store.id}
          filterOptions={(options, { inputValue }) =>
            options.filter((row) => matchesStore(row, inputValue.trim().toLowerCase()))
          }
          noOptionsText="Ninguna tienda inactiva coincide"
          openText="Abrir la lista"
          closeText="Cerrar la lista"
          renderOption={(props, row) => (
            <Box
              component="li"
              {...props}
              key={row.store.id}
            >
              <StoreOption row={row} />
            </Box>
          )}
          renderInput={(params) => (
            <TextField
              {...params}
              label="Tienda inactiva"
              helperText={`Escribe el nombre o el código postal. Hay ${rows.length.toLocaleString(
                'es-US'
              )} con números activos.`}
            />
          )}
          sx={{ flex: '3 1 260px', minWidth: 0 }}
        />
        <TextField
          select
          label="Distancia máxima"
          value={radiusMi}
          onChange={(e) => onRadiusChange(Number(e.target.value))}
          helperText="Hasta dónde buscarle tiendas activas."
          sx={{ flex: '1 1 180px' }}
        >
          {RADII_MI.map((miles) => (
            <MenuItem
              key={miles}
              value={miles}
            >
              {miles} millas
            </MenuItem>
          ))}
        </TextField>
      </Box>
    </Box>
  );
}
