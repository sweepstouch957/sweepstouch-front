'use client';

import {
  FilterPill,
  PanelCard,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { Box, Button, TextField } from '@mui/material';
import { PERIODS } from './period';
import StorePicker from './store-picker';
import type { MonitorFilters as Filters } from './use-monitor-filters';

const dateFieldSx = {
  width: { xs: 'calc(50% - 5px)', sm: 160 },
  '& .MuiOutlinedInput-root': { borderRadius: '12px', fontSize: 13.5 },
} as const;

/** Tienda y período, en una sola fila: valen para todas las vistas de abajo. */
export default function MonitorFilters({ filters }: { filters: Filters }) {
  return (
    <PanelCard
      aria-label="Filtros"
      sx={{
        px: 2,
        py: 1.5,
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 1.25,
      }}
    >
      <StorePicker
        value={filters.store}
        onChange={filters.setStore}
      />

      <Box
        role="group"
        aria-label="Período"
        sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}
      >
        {PERIODS.map((period) => (
          <FilterPill
            key={period.value}
            label={period.label}
            active={period.value === filters.period}
            onClick={() => filters.pickPeriod(period.value)}
          />
        ))}
      </Box>

      {filters.period === 'custom' && (
        <>
          <TextField
            size="small"
            type="date"
            label="Desde"
            value={filters.range.from || ''}
            onChange={(e) => filters.setDate('from', e.target.value)}
            InputLabelProps={{ shrink: true }}
            sx={dateFieldSx}
          />
          <TextField
            size="small"
            type="date"
            label="Hasta"
            value={filters.range.to || ''}
            onChange={(e) => filters.setDate('to', e.target.value)}
            InputLabelProps={{ shrink: true }}
            sx={dateFieldSx}
          />
        </>
      )}

      {filters.hasFilters && (
        <Button
          onClick={filters.clear}
          sx={{ ml: { md: 'auto' }, fontSize: 13, fontWeight: 600, textTransform: 'none' }}
        >
          Quitar filtros
        </Button>
      )}
    </PanelCard>
  );
}
