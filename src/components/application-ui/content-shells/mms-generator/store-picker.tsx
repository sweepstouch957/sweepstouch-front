'use client';

import type { Store } from '@/services/store.service';
import { Autocomplete, Avatar, Box, CircularProgress, TextField, Typography } from '@mui/material';

type Props = {
  stores: Store[];
  loading: boolean;
  value: Store | null;
  onChange: (store: Store | null) => void;
};

/** Buscador de tienda. Sólo salen las tiendas activas, primero las de más clientes. */
export default function StorePicker({ stores, loading, value, onChange }: Props) {
  return (
    <Autocomplete
      value={value}
      onChange={(_event, store) => onChange(store)}
      options={stores}
      loading={loading}
      getOptionLabel={(store) => store.name}
      isOptionEqualToValue={(option, selected) => option._id === selected._id}
      noOptionsText="No hay tiendas con ese nombre"
      loadingText="Cargando tiendas…"
      openText="Ver tiendas"
      closeText="Cerrar"
      clearText="Quitar tienda"
      renderOption={(props, store) => {
        const { key, ...rest } = props as typeof props & { key?: string };
        return (
          <Box
            component="li"
            key={key || store._id}
            {...rest}
            sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 1 }}
          >
            <Avatar
              src={store.image !== 'no-image.jpg' ? store.image : undefined}
              sx={{ width: 28, height: 28, bgcolor: 'primary.main', fontSize: 12 }}
            >
              {store.name?.charAt(0)?.toUpperCase()}
            </Avatar>
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontWeight: 600, fontSize: 13 }}>{store.name}</Typography>
              <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
                {[store.address, `${(store.customerCount || 0).toLocaleString('es')} clientes`]
                  .filter(Boolean)
                  .join(' · ')}
              </Typography>
            </Box>
          </Box>
        );
      }}
      renderInput={(params) => (
        <TextField
          {...params}
          label="Tienda"
          placeholder="Escribe el nombre de la tienda…"
          size="small"
          InputLabelProps={{ ...params.InputLabelProps, shrink: true }}
          InputProps={{
            ...params.InputProps,
            endAdornment: (
              <>
                {loading ? (
                  <CircularProgress
                    size={16}
                    aria-label="Cargando tiendas"
                  />
                ) : null}
                {params.InputProps.endAdornment}
              </>
            ),
          }}
        />
      )}
    />
  );
}
