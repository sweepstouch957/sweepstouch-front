'use client';

import {
  kitButton,
  panelDivider,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { Store } from '@/services/store.service';
import {
  Autocomplete,
  Box,
  Button,
  CircularProgress,
  MenuItem,
  TextField,
  Typography,
  type Theme,
} from '@mui/material';
import { STATUS_FILTERS, type StatusFilter } from './constants';

type Props = {
  status: StatusFilter;
  store: Store | null;
  /** Lo escrito en el buscador de tiendas. */
  storeSearch: string;
  storeOptions: Store[];
  searchingStores: boolean;
  onStatusChange: (next: StatusFilter) => void;
  onStoreChange: (next: Store | null) => void;
  onStoreSearchChange: (next: string) => void;
  onClear: () => void;
};

const fieldSx = { '& .MuiOutlinedInput-root': { borderRadius: '12px', fontSize: 13.5 } } as const;

/** Filtro por tienda y por estado, en una sola fila arriba de la lista. */
export default function RequestFilters({
  status,
  store,
  storeSearch,
  storeOptions,
  searchingStores,
  onStatusChange,
  onStoreChange,
  onStoreSearchChange,
  onClear,
}: Props) {
  return (
    <Box
      sx={{
        px: 2,
        py: 1.5,
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 1.25,
        borderBottom: (t: Theme) => `1px solid ${panelDivider(t)}`,
      }}
    >
      <Autocomplete
        size="small"
        sx={{ flex: '1 1 240px', maxWidth: { md: 380 } }}
        options={storeOptions}
        value={store}
        loading={searchingStores}
        getOptionLabel={(option) => option.name || ''}
        isOptionEqualToValue={(a, b) => a._id === b._id}
        onChange={(_, next) => onStoreChange(next)}
        onInputChange={(_, text, reason) => {
          if (reason === 'input') onStoreSearchChange(text);
        }}
        loadingText="Buscando tiendas…"
        noOptionsText={
          storeSearch.length < 2 ? 'Escribe al menos 2 letras' : 'Ninguna tienda coincide'
        }
        clearText="Quitar tienda"
        openText="Ver tiendas"
        closeText="Cerrar"
        renderOption={(props, option) => (
          <Box
            component="li"
            {...props}
            key={option._id}
          >
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontSize: 13.5, fontWeight: 600 }}>{option.name}</Typography>
              <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
                {option.address} · {(option.customerCount ?? 0).toLocaleString('es-US')} clientes
              </Typography>
            </Box>
          </Box>
        )}
        renderInput={(params) => (
          <TextField
            {...params}
            label="Tienda"
            placeholder="Escribe el nombre de la tienda"
            sx={fieldSx}
            InputProps={{
              ...params.InputProps,
              endAdornment: (
                <>
                  {searchingStores && (
                    <CircularProgress
                      size={16}
                      aria-label="Buscando"
                    />
                  )}
                  {params.InputProps.endAdornment}
                </>
              ),
            }}
          />
        )}
      />

      <TextField
        select
        size="small"
        label="Estado"
        value={status}
        onChange={(e) => onStatusChange(e.target.value as StatusFilter)}
        sx={{ flex: '1 1 180px', maxWidth: { md: 240 }, ...fieldSx }}
      >
        {STATUS_FILTERS.map((filter) => (
          <MenuItem
            key={filter.value}
            value={filter.value}
            sx={{ fontSize: 13.5 }}
          >
            {filter.label}
          </MenuItem>
        ))}
      </TextField>

      {(status !== 'all' || store) && (
        <Button
          onClick={onClear}
          sx={kitButton.outline}
        >
          Quitar filtros
        </Button>
      )}
    </Box>
  );
}
