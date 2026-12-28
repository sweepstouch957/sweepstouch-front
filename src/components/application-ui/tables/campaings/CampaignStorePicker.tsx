'use client';

import { useStoresWithoutFilters } from '@/hooks/stores/useStoresWithoutFilter';
import type { Store } from '@/services/store.service';
import { Autocomplete, Avatar, Box, CircularProgress, TextField, Typography } from '@mui/material';
import { StatusPill } from '../../content-shells/store-managment/panel-kit';

interface Props {
  /** Id de la tienda elegida; vacío = todas. */
  value?: string;
  onChange: (storeId: string) => void;
}

/** Filtro por tienda del listado general: se escribe el nombre y se elige de la lista. */
export default function CampaignStorePicker({ value, onChange }: Props) {
  const { data: stores = [], isLoading } = useStoresWithoutFilters();
  const selected: Store | null = (value && stores.find((s) => s._id === value)) || null;

  return (
    <Autocomplete
      sx={{ flex: { xs: '1 1 100%', sm: '1 1 200px' }, maxWidth: { sm: 300 }, minWidth: 0 }}
      size="small"
      options={stores}
      value={selected}
      loading={isLoading}
      onChange={(_, store) => onChange(store?._id || '')}
      getOptionLabel={(option) => option?.name ?? ''}
      isOptionEqualToValue={(option, current) => option._id === current._id}
      clearOnEscape
      loadingText="Cargando tiendas…"
      noOptionsText="No hay tiendas con ese nombre"
      clearText="Quitar la tienda"
      openText="Ver tiendas"
      closeText="Cerrar"
      renderOption={(props, option) => (
        <Box
          component="li"
          {...props}
          key={option._id}
          sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}
        >
          <Avatar
            src={option.image}
            alt=""
            variant="rounded"
            sx={{ width: 26, height: 26 }}
          />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography
              sx={{ fontSize: 13.5, fontWeight: 600 }}
              noWrap
            >
              {option.name}
            </Typography>
            <Typography
              sx={{ fontSize: 12, color: 'text.secondary' }}
              noWrap
            >
              {[option.address, option.zipCode].filter(Boolean).join(' · ')}
            </Typography>
          </Box>
          {!option.active && <StatusPill label="Inactiva" />}
        </Box>
      )}
      renderInput={(params) => (
        <TextField
          {...params}
          label="Tienda"
          placeholder="Todas las tiendas"
          InputLabelProps={{ ...params.InputLabelProps, shrink: true }}
          sx={{ '& .MuiOutlinedInput-root': { minHeight: 40, fontSize: 13, borderRadius: '12px' } }}
          InputProps={{
            ...params.InputProps,
            endAdornment: (
              <>
                {isLoading ? <CircularProgress size={16} /> : null}
                {params.InputProps.endAdornment}
              </>
            ),
          }}
        />
      )}
    />
  );
}
