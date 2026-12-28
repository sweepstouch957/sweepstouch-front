'use client';

import { Box, Button, FormControlLabel, MenuItem, Switch, TextField, Typography } from '@mui/material';
import RangePickerField from 'src/components/base/range-picker-field';
import {
  ANY,
  DELIVERY_OPTIONS,
  PLATFORM_OPTIONS,
  TYPE_OPTIONS,
} from './campaign-constants';
import type { CampaignListFilters } from './use-campaigns-list';

/** Los filtros de este bloque: fechas, tipo, proveedor, entrega y Circularss. */
export const ADVANCED_CLEARED = {
  type: '',
  platform: '',
  startDate: '',
  endDate: '',
  deliveryRate: '',
  circularss: '',
} as const;

/** Cuántos están puestos (el rango de fechas cuenta una vez). */
export const advancedFiltersOn = (filters: CampaignListFilters) =>
  [
    filters.type,
    filters.platform,
    filters.deliveryRate,
    filters.circularss,
    filters.startDate || filters.endDate,
  ].filter(Boolean).length;

const fieldSx = {
  '& .MuiOutlinedInput-root': { height: 40, fontSize: 13, borderRadius: '12px' },
} as const;

const clearSx = {
  minHeight: 40,
  px: 1.25,
  borderRadius: '12px',
  fontSize: 13,
  fontWeight: 600,
  textTransform: 'none',
  whiteSpace: 'nowrap',
  color: 'text.secondary',
  '&:hover': { color: 'primary.main', bgcolor: 'transparent' },
} as const;

const PLATFORM_CHOICES = [{ value: ANY, label: 'Todos' }, ...PLATFORM_OPTIONS];

function SelectFilter({
  label,
  value,
  options,
  width,
  onChange,
}: {
  label: string;
  value?: string;
  options: ReadonlyArray<{ value: string; label: string }>;
  width: number;
  /** Recibe '' cuando se elige "sin filtrar". */
  onChange: (value: string) => void;
}) {
  return (
    <TextField
      select
      size="small"
      label={label}
      value={value || ANY}
      onChange={(e) => onChange(e.target.value === ANY ? '' : e.target.value)}
      // En el teléfono cada selector ocupa el ancho que necesita para leerse entero.
      sx={{ flex: { xs: '1 1 160px', sm: `0 0 ${width}px` }, minWidth: 0, ...fieldSx }}
    >
      {options.map((option) => (
        <MenuItem
          key={option.value}
          value={option.value}
          sx={{ fontSize: 13 }}
        >
          {option.label}
        </MenuItem>
      ))}
    </TextField>
  );
}

interface Props {
  filters: CampaignListFilters;
  /** Cambia sólo los filtros que recibe; quien lo usa vuelve a la página 1. */
  onChange: (patch: Partial<CampaignListFilters>) => void;
  /** Si llega, se ofrece "Quitar estos filtros". */
  onClear?: () => void;
}

/** Filtros que no se usan todos los días: fechas de envío, tipo, proveedor, entrega y Circularss. */
export default function CampaignAdvancedFilters({ filters, onChange, onClear }: Props) {
  const onlyCircularss = filters.circularss === 'true';
  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.25 }}>
      <Box sx={{ flex: { xs: '1 1 100%', sm: '0 0 230px' }, ...fieldSx }}>
        <RangePickerField
          label="Fechas de envío"
          value={{ startYmd: filters.startDate || '', endYmd: filters.endDate || '' }}
          onChange={({ startYmd, endYmd }) => onChange({ startDate: startYmd, endDate: endYmd })}
        />
      </Box>
      <SelectFilter
        label="Tipo de mensaje"
        value={filters.type}
        options={TYPE_OPTIONS}
        width={170}
        onChange={(type) => onChange({ type })}
      />
      <SelectFilter
        label="Proveedor"
        value={filters.platform}
        options={PLATFORM_CHOICES}
        width={140}
        onChange={(platform) => onChange({ platform })}
      />
      <SelectFilter
        label="Entrega"
        value={filters.deliveryRate}
        options={DELIVERY_OPTIONS}
        width={190}
        onChange={(deliveryRate) => onChange({ deliveryRate })}
      />
      <FormControlLabel
        sx={{ mx: 0, gap: 0.5 }}
        control={
          <Switch
            size="small"
            checked={onlyCircularss}
            onChange={(e) => onChange({ circularss: e.target.checked ? 'true' : '' })}
          />
        }
        label={
          <Typography
            sx={{
              fontSize: 13,
              fontWeight: onlyCircularss ? 700 : 400,
              color: onlyCircularss ? 'text.primary' : 'text.secondary',
            }}
          >
            Sólo tiendas{' '}
            <Box
              component="span"
              sx={{ fontWeight: 700 }}
            >
              Circularss
            </Box>
          </Typography>
        }
      />
      {onClear && (
        <Button
          onClick={onClear}
          sx={clearSx}
        >
          Quitar estos filtros
        </Button>
      )}
    </Box>
  );
}
