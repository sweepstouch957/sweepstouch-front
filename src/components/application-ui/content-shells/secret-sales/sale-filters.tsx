'use client';

import {
  FilterPill,
  panelDivider,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { Box, InputBase, type Theme } from '@mui/material';
import { SALE_STATUSES, type SaleFilter } from './constants';

type Props = {
  search: string;
  status: SaleFilter;
  onSearchChange: (next: string) => void;
  onStatusChange: (next: SaleFilter) => void;
};

const FILTERS: { value: SaleFilter; label: string }[] = [
  { value: 'all', label: 'Todas' },
  ...SALE_STATUSES.map((s) => ({ value: s.value, label: s.plural })),
];

/** Buscador por título y filtro por estado, en una sola fila arriba de la lista. */
export function SaleFilters({ search, status, onSearchChange, onStatusChange }: Props) {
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
        placeholder="Buscar por título…"
        inputProps={{ 'aria-label': 'Buscar venta secreta' }}
        sx={{
          flex: '1 1 220px',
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
