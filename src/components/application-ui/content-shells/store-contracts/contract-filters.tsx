'use client';

import {
  FilterPill,
  panelDivider,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { Box, CircularProgress, InputBase, type Theme } from '@mui/material';
import { CONTRACT_STATUSES, type StatusFilter } from './constants';

type Props = {
  search: string;
  status: StatusFilter;
  /** Hay una búsqueda en camino: se avisa dentro del buscador. */
  searching: boolean;
  onSearchChange: (next: string) => void;
  onStatusChange: (next: StatusFilter) => void;
};

const FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'Todos' },
  ...CONTRACT_STATUSES.map((s) => ({ value: s.value, label: s.plural })),
];

/** Buscador y filtro por estado, en una sola fila arriba de la lista. */
export default function ContractFilters({
  search,
  status,
  searching,
  onSearchChange,
  onStatusChange,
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
      <InputBase
        type="search"
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
        placeholder="Buscar por tienda, teléfono o correo…"
        inputProps={{ 'aria-label': 'Buscar contrato' }}
        endAdornment={
          searching ? (
            <CircularProgress
              size={16}
              aria-label="Buscando"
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
        aria-label="Filtrar por estado"
        sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}
      >
        {FILTERS.map((filter) => (
          <FilterPill
            key={filter.value}
            label={filter.label}
            active={filter.value === status}
            onClick={() => onStatusChange(filter.value)}
          />
        ))}
      </Box>
    </Box>
  );
}
