'use client';

import { Box, Button, MenuItem, TextField, Typography } from '@mui/material';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { esES } from '@mui/x-date-pickers/locales';
import { parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import type { ReactNode } from 'react';
import { METHOD_CHOICES, type Method } from './constants';
import { PERIOD_CHOICES, type PeriodChoice, type PeriodState } from './use-period';

const pickerTexts = esES.components.MuiLocalizationProvider.defaultProps.localeText;
const fieldSx = {
  flex: '1 1 200px',
  maxWidth: { sm: 270 },
  '& .MuiOutlinedInput-root': { borderRadius: '12px', fontSize: 13.5, bgcolor: 'background.paper' },
} as const;
const dateSlot = { textField: { size: 'small', sx: { ...fieldSx, flex: '1 1 140px' } } } as const;

/** Lista desplegable con su etiqueta siempre a la vista. */
export function FilterSelect<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: ReadonlyArray<{ value: T; label: string }>;
  onChange: (next: T) => void;
}) {
  return (
    <TextField
      select
      size="small"
      label={label}
      value={value}
      onChange={(e) => onChange(e.target.value as T)}
      sx={fieldSx}
    >
      {options.map((option) => (
        <MenuItem
          key={option.value}
          value={option.value}
          sx={{ fontSize: 13.5 }}
        >
          {option.label}
        </MenuItem>
      ))}
    </TextField>
  );
}

const toDate = (ymd: string) => (ymd ? parseISO(ymd) : null);
/** A medio escribir, el campo entrega fechas inválidas o años como 0002: no se consultan. */
const isUsable = (date: Date | null): date is Date => !!date && date.getFullYear() >= 2000;

function CustomDates({ period }: { period: PeriodState }) {
  const start = toDate(period.range.startYmd);
  const end = toDate(period.range.endYmd);
  return (
    <LocalizationProvider
      dateAdapter={AdapterDateFns}
      adapterLocale={es}
      localeText={pickerTexts}
    >
      <DatePicker
        label="Desde"
        value={start}
        maxDate={end ?? undefined}
        onChange={(date) => isUsable(date) && period.pickStart(date)}
        slotProps={dateSlot}
      />
      <DatePicker
        label="Hasta"
        value={end}
        minDate={start ?? undefined}
        onChange={(date) => isUsable(date) && period.pickEnd(date)}
        slotProps={dateSlot}
      />
    </LocalizationProvider>
  );
}

type Props = {
  period: PeriodState;
  method: Method;
  onMethodChange: (next: Method) => void;
  /** Hay algún filtro puesto: sólo entonces aparece «Quitar filtros». */
  active: boolean;
  onClear: () => void;
  /** Cuánto se encontró con estos filtros. */
  result: ReactNode;
  /** Filtros propios de la página, antes de los comunes. */
  children?: ReactNode;
};

/** De qué fechas y de qué forma de registro son los números, en una fila. */
export function FilterBar({
  period,
  method,
  onMethodChange,
  active,
  onClear,
  result,
  children,
}: Props) {
  return (
    <Box
      role="group"
      aria-label="Filtros"
      sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.25 }}
    >
      {children}
      <FilterSelect<PeriodChoice>
        label="Fechas"
        value={period.choice}
        options={PERIOD_CHOICES}
        onChange={period.choose}
      />
      {period.choice === 'custom' && <CustomDates period={period} />}
      <FilterSelect
        label="Cómo se registraron"
        value={method}
        options={METHOD_CHOICES}
        onChange={onMethodChange}
      />
      {active && (
        <Button
          onClick={onClear}
          sx={{ minHeight: 40, px: 1, fontSize: 13, fontWeight: 600, textTransform: 'none' }}
          color="inherit"
        >
          Quitar filtros
        </Button>
      )}
      <Typography
        role="status"
        sx={{ fontSize: 13, color: 'text.secondary', ml: { md: 'auto' } }}
      >
        {result}
      </Typography>
    </Box>
  );
}
