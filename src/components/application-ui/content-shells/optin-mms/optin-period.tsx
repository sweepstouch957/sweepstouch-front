'use client';

import { Segmented } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import {
  PRESETS,
  type Preset,
} from '@/components/application-ui/content-shells/store-managment/panel/optin/use-store-optin';
import { Box } from '@mui/material';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { esES } from '@mui/x-date-pickers/locales';
import { es } from 'date-fns/locale';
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
    sx: { width: { xs: '100%', sm: 160 }, bgcolor: 'background.paper', borderRadius: 1 },
  },
} as const;

/**
 * De qué fechas son los números de la página. Las fechas están siempre a la vista: tocar un mes
 * las llena, y cambiarlas a mano deja los meses sin marcar.
 */
export default function OptinPeriod({ period, onPresetChange, onStartChange, onEndChange }: Props) {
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
        <Box sx={{ display: 'flex', gap: 1.25, width: { xs: '100%', sm: 'auto' } }}>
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
        </Box>
      </Box>
    </LocalizationProvider>
  );
}
