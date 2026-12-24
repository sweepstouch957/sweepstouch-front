'use client';

import { Segmented } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import {
  PRESETS,
  type Preset,
} from '@/components/application-ui/content-shells/store-managment/panel/optin/use-store-optin';
import { Box, Button } from '@mui/material';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { esES } from '@mui/x-date-pickers/locales';
import { es } from 'date-fns/locale';
import { useState } from 'react';
import type { MonthPreset, Period } from './constants';

type Props = {
  period: Period;
  onPresetChange: (preset: MonthPreset) => void;
  onStartChange: (date: Date) => void;
  onEndChange: (date: Date) => void;
};

/** A medio escribir el campo entrega una fecha inválida: con ella no se consulta nada. */
const isValidDate = (date: Date | null): date is Date => !!date && !Number.isNaN(date.getTime());

/** Los textos del calendario (Aceptar, Cancelar, «Elige una fecha») en español. */
const pickerTexts = esES.components.MuiLocalizationProvider.defaultProps.localeText;

const dateField = {
  textField: {
    size: 'small',
    sx: { width: 160, bgcolor: 'background.paper', borderRadius: 1 },
  },
} as const;

/** De qué fechas son los números de la página: un mes de la lista o fechas elegidas a mano. */
export default function OptinPeriod({ period, onPresetChange, onStartChange, onEndChange }: Props) {
  const [datesOpen, setDatesOpen] = useState(false);
  const custom = period.preset === 'custom';
  // Con fechas a mano no se ocultan: los números de abajo dependen de ellas.
  const showDates = datesOpen || custom;

  const toggleDates = () => {
    if (custom) onPresetChange('current');
    setDatesOpen(!showDates);
  };

  return (
    <LocalizationProvider
      dateAdapter={AdapterDateFns}
      adapterLocale={es}
      localeText={pickerTexts}
    >
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.25 }}>
        <Segmented<Preset>
          ariaLabel="Mes de los números"
          value={period.preset}
          onChange={(next) => next !== 'custom' && onPresetChange(next)}
          options={PRESETS}
        />
        <Button
          aria-expanded={showDates}
          onClick={toggleDates}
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
          {custom ? 'Volver a este mes' : showDates ? 'Ocultar fechas' : 'Otras fechas'}
        </Button>
        {showDates && (
          <>
            <DatePicker
              label="Desde"
              value={period.start}
              onChange={(date) => isValidDate(date) && onStartChange(date)}
              maxDate={period.end}
              slotProps={dateField}
            />
            <DatePicker
              label="Hasta"
              value={period.end}
              onChange={(date) => isValidDate(date) && onEndChange(date)}
              minDate={period.start}
              slotProps={dateField}
            />
          </>
        )}
      </Box>
    </LocalizationProvider>
  );
}
