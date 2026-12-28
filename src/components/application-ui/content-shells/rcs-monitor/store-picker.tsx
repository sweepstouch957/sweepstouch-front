'use client';

import { useStoreSearch } from '@/hooks/fetching/stores/useStoreSearch';
import type { Store } from '@/services/store.service';
import { Autocomplete, Avatar, Box, TextField, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { avatarSx, rowMetaSx, rowTitleSx } from './monitor-ui';

/** Buscador de tienda: vacío significa "todas las tiendas". */
export default function StorePicker({
  value,
  onChange,
}: {
  value: Store | null;
  onChange: (store: Store | null) => void;
}) {
  const [term, setTerm] = useState('');
  const { options, loading } = useStoreSearch(term);

  // «Quitar filtros» vacía la tienda desde afuera: el texto del campo se va con ella.
  useEffect(() => {
    if (!value) setTerm('');
  }, [value]);

  return (
    <Autocomplete
      size="small"
      options={options}
      loading={loading}
      value={value}
      onChange={(_, store) => {
        onChange(store);
        // El texto del campo se maneja acá: al elegir queda el nombre completo.
        setTerm(store?.name || '');
      }}
      inputValue={term}
      onInputChange={(_, text, reason) => {
        // MUI "resetea" el texto cada vez que llegan resultados: se ignora para no borrar lo escrito.
        if (reason !== 'reset') setTerm(text);
      }}
      // La búsqueda la hace el servidor; filtrar otra vez acá escondería resultados válidos.
      filterOptions={(found) => found}
      getOptionLabel={(store) => store?.name || store?.slug || ''}
      isOptionEqualToValue={(option, selected) => option._id === selected._id}
      noOptionsText={
        term.trim().length < 2 ? 'Escribe al menos 2 letras' : 'No se encontró ninguna tienda'
      }
      loadingText="Buscando…"
      clearText="Quitar tienda"
      openText="Abrir"
      closeText="Cerrar"
      sx={{ flex: '1 1 260px', maxWidth: { md: 420 } }}
      renderInput={(params) => (
        <TextField
          {...params}
          label="Tienda"
          placeholder="Todas las tiendas"
          InputLabelProps={{ ...params.InputLabelProps, shrink: true }}
          sx={{ '& .MuiOutlinedInput-root': { borderRadius: '12px', fontSize: 13.5 } }}
        />
      )}
      // La llave que arma MUI sale del nombre, y hay tiendas con el mismo nombre: se usa el id.
      renderOption={({ key: _nameKey, ...optionProps }, store) => (
        <Box
          component="li"
          key={store._id}
          {...optionProps}
          sx={{ gap: 1.25 }}
        >
          <Avatar
            src={store.image}
            alt=""
            sx={avatarSx}
          >
            {(store.name || '?').charAt(0)}
          </Avatar>
          <Box sx={{ minWidth: 0 }}>
            <Typography
              noWrap
              sx={rowTitleSx}
            >
              {store.name}
            </Typography>
            <Typography
              noWrap
              sx={rowMetaSx}
            >
              {store.address || store.slug}
            </Typography>
          </Box>
        </Box>
      )}
    />
  );
}
