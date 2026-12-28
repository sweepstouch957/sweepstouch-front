'use client';

import RangePickerField, { type RangePickerValue } from '@/components/base/range-picker-field';
import { Box, Button, CircularProgress, Collapse, MenuItem, Stack, TextField } from '@mui/material';
import { useState } from 'react';
import { kitButton, Segmented } from '../../panel-kit';
import {
  METHOD_OPTIONS,
  PERIOD_OPTIONS,
  type MethodFilter,
  type Period,
  type PresetPeriod,
} from './constants';

export type Scope = 'active' | 'all';

const SCOPE_OPTIONS: { value: Scope; label: string }[] = [
  { value: 'active', label: 'Sorteo activo' },
  { value: 'all', label: 'Todos los sorteos' },
];

interface Props {
  scope: Scope;
  onScopeChange: (next: Scope) => void;
  /** Sin sorteo activo sólo se pueden ver todos los sorteos. */
  hasActiveSweepstake: boolean;
  period: Period;
  onPeriodChange: (next: PresetPeriod) => void;
  dateRange: RangePickerValue;
  onDateRangeChange: (next: RangePickerValue) => void;
  method: MethodFilter;
  onMethodChange: (next: MethodFilter) => void;
  /** Hay fechas a mano o un método elegido. */
  hasExtraFilters: boolean;
  onResetFilters: () => void;
  onExport: () => void;
  exporting: boolean;
}

/**
 * De qué sorteo y de qué días son los números, y la descarga. Las fechas a mano
 * y el filtro por método quedan plegados: se usan poco y el diseño no los muestra.
 */
export default function StatsToolbar({
  scope,
  onScopeChange,
  hasActiveSweepstake,
  period,
  onPeriodChange,
  dateRange,
  onDateRangeChange,
  method,
  onMethodChange,
  hasExtraFilters,
  onResetFilters,
  onExport,
  exporting,
}: Props) {
  const [moreOpen, setMoreOpen] = useState(false);
  // Con un filtro puesto no se pliega: los números de abajo dependen de él.
  const open = moreOpen || hasExtraFilters;

  const toggleMore = () => {
    if (hasExtraFilters) onResetFilters();
    setMoreOpen(!open);
  };

  return (
    <Box>
      <Stack
        direction="row"
        flexWrap="wrap"
        alignItems="center"
        gap={1.25}
      >
        <Segmented
          ariaLabel="De qué sorteo son los números"
          value={scope}
          onChange={onScopeChange}
          options={hasActiveSweepstake ? SCOPE_OPTIONS : SCOPE_OPTIONS.slice(1)}
        />
        <Segmented<Period>
          ariaLabel="Período"
          value={period}
          onChange={(next) => next !== 'custom' && onPeriodChange(next)}
          options={PERIOD_OPTIONS}
        />
        <Button
          aria-expanded={open}
          onClick={toggleMore}
          sx={{
            minHeight: 40,
            px: 1,
            fontSize: 13,
            fontWeight: 600,
            textTransform: 'none',
            color: 'text.secondary',
            '&:hover': { color: 'primary.main', bgcolor: 'transparent' },
          }}
        >
          {hasExtraFilters ? 'Quitar filtros' : open ? 'Ocultar filtros' : 'Otras fechas y filtros'}
        </Button>
        <Box sx={{ flex: '1 1 40px' }} />
        <Button
          onClick={onExport}
          disabled={exporting}
          startIcon={
            exporting ? (
              <CircularProgress
                size={14}
                color="inherit"
              />
            ) : undefined
          }
          sx={kitButton.outline}
        >
          {exporting ? 'Descargando…' : 'Descargar participantes'}
        </Button>
      </Stack>

      <Collapse
        in={open}
        unmountOnExit
      >
        <Stack
          direction="row"
          flexWrap="wrap"
          gap={1.25}
          sx={{ mt: 1.25 }}
        >
          <RangePickerField
            label="Fechas"
            value={dateRange}
            onChange={onDateRangeChange}
            fullWidth={false}
            sx={{ flex: '1 1 240px', maxWidth: 340, bgcolor: 'background.paper', borderRadius: 1 }}
          />
          <TextField
            select
            size="small"
            label="Por dónde se registraron"
            value={method}
            onChange={(e) => onMethodChange(e.target.value as MethodFilter)}
            sx={{ flex: '1 1 200px', maxWidth: 260, bgcolor: 'background.paper', borderRadius: 1 }}
          >
            <MenuItem value="all">Todas las vías</MenuItem>
            {METHOD_OPTIONS.map((option) => (
              <MenuItem
                key={option.value}
                value={option.value}
              >
                {option.label}
              </MenuItem>
            ))}
          </TextField>
        </Stack>
      </Collapse>
    </Box>
  );
}
