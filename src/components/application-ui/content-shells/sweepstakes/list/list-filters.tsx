'use client';

import { Box, Button, CircularProgress, MenuItem, TextField, Typography, type Theme } from '@mui/material';
import { panelDivider, Segmented } from '../../store-managment/panel-kit';
import { rowActionSx } from '../../store-managment/panel/billing/billing-ui';
import {
  DEFAULT_FILTERS,
  END_OPTIONS,
  hasExtraFilters,
  SORT_OPTIONS,
  STATUS_OPTIONS,
  type EndValue,
  type ListFilters as Filters,
  type SortValue,
} from './list-model';

const fieldSx = {
  '& .MuiOutlinedInput-root': { height: 40, borderRadius: '12px', fontSize: 13.5 },
  '& .MuiInputLabel-root': { fontSize: 13.5 },
} as const;

type Props = {
  filters: Filters;
  total: number;
  /** Primera carga: todavía no se sabe cuántos hay. */
  loading: boolean;
  updating: boolean;
  onChange: (next: Partial<Filters>) => void;
};

/** Estado en pestañas; buscar, cuándo termina y orden en una fila, cada uno con su nombre. */
export default function ListFilters({ filters, total, loading, updating, onChange }: Props) {
  const select = <T extends string>(
    label: string,
    value: T,
    options: ReadonlyArray<{ value: T; label: string }>,
    set: (value: T) => void
  ) => (
    <TextField
      select
      size="small"
      label={label}
      value={value}
      onChange={(e) => set(e.target.value as T)}
      sx={{ ...fieldSx, flex: { xs: '1 1 100%', sm: '1 1 190px' }, maxWidth: { sm: 240 } }}
    >
      {options.map((o) => (
        <MenuItem
          key={o.value}
          value={o.value}
          sx={{ fontSize: 13.5 }}
        >
          {o.label}
        </MenuItem>
      ))}
    </TextField>
  );

  const date = (label: string, key: 'endFrom' | 'endTo') => (
    <TextField
      type="date"
      size="small"
      label={label}
      value={filters[key]}
      onChange={(e) => onChange({ [key]: e.target.value })}
      InputLabelProps={{ shrink: true }}
      sx={{ ...fieldSx, flex: '1 1 140px', maxWidth: { sm: 180 } }}
    />
  );

  return (
    <Box
      sx={{
        p: 2,
        display: 'grid',
        gap: 1.5,
        borderBottom: (t: Theme) => `1px solid ${panelDivider(t)}`,
      }}
    >
      <Box>
        <Segmented
          ariaLabel="Qué sorteos ver"
          value={filters.status}
          onChange={(status) => onChange({ status })}
          options={STATUS_OPTIONS}
        />
      </Box>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.25 }}>
        <TextField
          size="small"
          type="search"
          label="Buscar"
          placeholder="Nombre del sorteo, tienda o código"
          value={filters.search}
          onChange={(e) => onChange({ search: e.target.value })}
          InputLabelProps={{ shrink: true }}
          sx={{ ...fieldSx, flex: { xs: '1 1 100%', sm: '2 1 260px' } }}
        />
        {select<EndValue>('Cuándo termina', filters.end, END_OPTIONS, (end) => onChange({ end }))}
        {filters.end === 'custom' && date('Desde el día', 'endFrom')}
        {filters.end === 'custom' && date('Hasta el día', 'endTo')}
        {select<SortValue>('Mostrar primero', filters.sort, SORT_OPTIONS, (sort) => onChange({ sort }))}
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minHeight: 30 }}>
        <Typography
          aria-live="polite"
          sx={{ fontSize: 13, color: 'text.secondary' }}
        >
          {loading ? 'Cargando sorteos…' : `${total.toLocaleString('en-US')} ${total === 1 ? 'sorteo' : 'sorteos'}`}
        </Typography>
        {updating && (
          <CircularProgress
            size={14}
            aria-label="Actualizando"
          />
        )}
        {hasExtraFilters(filters) && (
          <Button
            onClick={() => onChange({ ...DEFAULT_FILTERS, status: filters.status, sort: filters.sort })}
            sx={{ ...rowActionSx, color: 'primary.main' }}
          >
            Quitar filtros
          </Button>
        )}
      </Box>
    </Box>
  );
}
