'use client';

import {
  FilterPill,
  panelDivider,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { Box, CircularProgress, InputBase, TextField, type Theme } from '@mui/material';
import { SORT_CHOICES, sortKey, type Sort } from './constants';

type Props = {
  search: string;
  onlyWithData: boolean;
  sort: Sort;
  /** Se están trayendo números nuevos: se avisa dentro del buscador. */
  refreshing: boolean;
  onSearchChange: (next: string) => void;
  onOnlyWithDataChange: (next: boolean) => void;
  onSortChange: (next: Sort) => void;
};

/** Buscador, qué tiendas mostrar y (en el teléfono) el orden, en una fila sobre la lista. */
export default function OptinFilters({
  search,
  onlyWithData,
  sort,
  refreshing,
  onSearchChange,
  onOnlyWithDataChange,
  onSortChange,
}: Props) {
  // Un orden puesto desde la tabla puede no estar en la lista: el selector queda sin elegir.
  const sortValue = SORT_CHOICES.some((choice) => sortKey(choice.sort) === sortKey(sort))
    ? sortKey(sort)
    : '';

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
      <InputBase
        type="search"
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
        placeholder="Buscar tienda por nombre…"
        inputProps={{ 'aria-label': 'Buscar tienda' }}
        endAdornment={
          refreshing ? (
            <CircularProgress
              size={16}
              aria-label="Actualizando los números"
            />
          ) : null
        }
        sx={{
          flex: '1 1 240px',
          height: 40,
          px: 1.75,
          borderRadius: '12px',
          border: '1px solid',
          borderColor: 'divider',
          fontSize: 13.5,
          '&.Mui-focused': { borderColor: 'primary.main' },
        }}
      />

      <Box
        role="group"
        aria-label="Qué tiendas mostrar"
        sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}
      >
        <FilterPill
          label="Con registros"
          active={onlyWithData}
          onClick={() => onOnlyWithDataChange(true)}
        />
        <FilterPill
          label="Todas las tiendas"
          active={!onlyWithData}
          onClick={() => onOnlyWithDataChange(false)}
        />
      </Box>

      {/* En pantallas anchas el orden se cambia tocando el encabezado de la tabla. */}
      <TextField
        select
        size="small"
        label="Ordenar por"
        value={sortValue}
        onChange={(e) => {
          const choice = SORT_CHOICES.find((c) => sortKey(c.sort) === e.target.value);
          if (choice) onSortChange(choice.sort);
        }}
        SelectProps={{ native: true }}
        InputLabelProps={{ shrink: true }}
        sx={{
          display: { xs: 'inline-flex', md: 'none' },
          flex: '1 1 200px',
          '& .MuiOutlinedInput-root': { borderRadius: '12px', fontSize: 13.5 },
        }}
      >
        {!sortValue && <option value="">Elige un orden</option>}
        {SORT_CHOICES.map((choice) => (
          <option
            key={sortKey(choice.sort)}
            value={sortKey(choice.sort)}
          >
            {choice.label}
          </option>
        ))}
      </TextField>
    </Box>
  );
}
