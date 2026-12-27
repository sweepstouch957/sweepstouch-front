'use client';

import { useStoreSearch } from '@/hooks/fetching/stores/useStoreSearch';
import type { Store } from '@/services/store.service';
import { Autocomplete, TextField } from '@mui/material';
import { useState } from 'react';

/** El id de la tienda: según la consulta llega como `_id` o como `id`. */
export const storeIdOf = (store: Store): string => (store as any)._id || (store as any).id;

/** Buscador de tiendas por nombre, contra el servidor. */
export default function StoreSearchField({
  value,
  onChange,
  label,
  helperText,
  status,
}: {
  value: Store | null;
  onChange: (store: Store | null) => void;
  label: string;
  helperText: string;
  status?: 'active';
}) {
  const [term, setTerm] = useState('');
  const { options, loading, needsMoreChars } = useStoreSearch(term, { enabled: true, status });

  return (
    <Autocomplete
      options={options}
      loading={loading}
      loadingText="Buscando…"
      value={value}
      onChange={(_, next) => onChange(next)}
      onInputChange={(_, next) => setTerm(next)}
      getOptionLabel={(store) => store.name || ''}
      getOptionKey={storeIdOf}
      isOptionEqualToValue={(option, selected) => storeIdOf(option) === storeIdOf(selected)}
      // El servidor ya filtró.
      filterOptions={(all) => all}
      noOptionsText={
        term.trim() && !needsMoreChars
          ? 'Ninguna tienda coincide'
          : 'Escribe al menos 2 letras del nombre'
      }
      clearText="Quitar"
      openText="Abrir"
      closeText="Cerrar"
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          helperText={helperText}
        />
      )}
    />
  );
}
