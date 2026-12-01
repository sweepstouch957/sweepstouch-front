'use client';

/**
 * Barra de filtros: año, fechas y tienda. Presentacional.
 * El texto del buscador de tiendas vive acá adentro: escribir en él sólo vuelve a pintar esta
 * barra, no las gráficas ni las tablas.
 */
import { useStoreSearch } from '@/hooks/fetching/stores/useStoreSearch';
import type { Store } from '@/services/store.service';
import { Autocomplete, MenuItem, Stack, TextField } from '@mui/material';
import { memo, useState } from 'react';
import { YEARS } from './use-promoted-filters';

const SHRINK = { shrink: true };
const YEAR_SELECT = {
  displayEmpty: true,
  renderValue: (v: unknown) => (v ? String(v) : 'Personalizado'),
};
const keepAll = (options: Store[]) => options; // la búsqueda ya viene filtrada del backend
const storeLabel = (o: Store) => o.name || o.slug || '';
const sameStore = (a: Store, b: Store) => a._id === b._id;

function PromotedProductsFilters({
  from,
  to,
  year,
  store,
  onFrom,
  onTo,
  onYear,
  onStore,
}: {
  from: string;
  to: string;
  year: number | '';
  store: Store | null;
  onFrom: (value: string) => void;
  onTo: (value: string) => void;
  onYear: (year: number) => void;
  onStore: (store: Store | null) => void;
}) {
  const [term, setTerm] = useState('');
  const { options, loading } = useStoreSearch(term);

  return (
    <Stack
      direction={{ xs: 'column', md: 'row' }}
      gap={1.5}
      sx={{ mb: 1 }}
    >
      <TextField
        select
        size="small"
        label="Año"
        value={year}
        onChange={(e) => onYear(Number(e.target.value))}
        sx={{ minWidth: 130 }}
        SelectProps={YEAR_SELECT}
        InputLabelProps={SHRINK}
      >
        {YEARS.map((y) => (
          <MenuItem
            key={y}
            value={y}
          >
            {y}
          </MenuItem>
        ))}
      </TextField>
      <TextField
        size="small"
        type="date"
        label="Desde"
        value={from}
        onChange={(e) => onFrom(e.target.value)}
        InputLabelProps={SHRINK}
      />
      <TextField
        size="small"
        type="date"
        label="Hasta"
        value={to}
        onChange={(e) => onTo(e.target.value)}
        InputLabelProps={SHRINK}
      />
      <Autocomplete
        size="small"
        sx={{ width: { xs: '100%', md: 360 } }}
        options={options}
        loading={loading}
        value={store}
        onChange={(_, v) => onStore(v)}
        inputValue={term}
        onInputChange={(_, v) => setTerm(v)}
        filterOptions={keepAll}
        getOptionLabel={storeLabel}
        isOptionEqualToValue={sameStore}
        renderInput={(params) => (
          <TextField
            {...params}
            label="Tienda (vacío = todas)"
            placeholder="Escribe 2+ letras…"
          />
        )}
      />
    </Stack>
  );
}

export default memo(PromotedProductsFilters);
