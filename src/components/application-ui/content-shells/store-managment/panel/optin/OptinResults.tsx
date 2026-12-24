'use client';

import { Alert, Button, Collapse, Stack, Typography } from '@mui/material';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { es } from 'date-fns/locale';
import { useState } from 'react';
import { Segmented, StatRow, StatTile } from '../../panel-kit';
import { money, num } from '../sweepstakes/constants';
import OptinTrendCard from './OptinTrendCard';
import { costPriceFor, PRESETS, useStoreOptin, type OptinMode, type Preset } from './use-store-optin';

const isValidDate = (d: Date | null): d is Date => !!d && !Number.isNaN(d.getTime());

const dateField = {
  textField: { size: 'small', sx: { width: 160, bgcolor: 'background.paper', borderRadius: 1 } },
} as const;

interface Props {
  storeId: string;
  /** La opción elegida arriba: de ella sale el precio del costo estimado. */
  mode: OptinMode;
}

/**
 * Bloque "Resultados" de Captación: cuántos clientes se registraron en el mes,
 * a cuántos se les mandó la confirmación y cuánto costó.
 */
export default function OptinResults({ storeId, mode }: Props) {
  const price = costPriceFor(mode);
  const optin = useStoreOptin(storeId, price);
  const [datesOpen, setDatesOpen] = useState(false);
  const custom = optin.activePreset === 'custom';
  // Con fechas a mano no se pliega: los números de abajo dependen de ellas.
  const showDates = datesOpen || custom;

  const toggleDates = () => {
    if (custom) optin.applyPreset('current');
    setDatesOpen(!showDates);
  };

  /** Mientras carga o si falló no se pinta un cero que parezca real. */
  const shown = (value: string) => (optin.isLoading || !optin.hasData ? '—' : value);

  return (
    <LocalizationProvider
      dateAdapter={AdapterDateFns}
      adapterLocale={es}
    >
      <Stack gap={2}>
        <Stack
          direction="row"
          flexWrap="wrap"
          alignItems="center"
          gap={1.25}
        >
          <Typography
            component="h2"
            sx={{ flex: '1 1 200px', fontSize: 15, fontWeight: 700 }}
          >
            Resultados
          </Typography>
          <Segmented<Preset>
            ariaLabel="Mes de los resultados"
            value={optin.activePreset}
            onChange={(next) => next !== 'custom' && optin.applyPreset(next)}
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
        </Stack>

        <Collapse
          in={showDates}
          unmountOnExit
        >
          <Stack
            direction="row"
            flexWrap="wrap"
            justifyContent="flex-end"
            gap={1.25}
          >
            <DatePicker
              label="Desde"
              value={optin.startDate}
              onChange={(d) => isValidDate(d) && optin.pickStart(d)}
              maxDate={optin.endDate}
              slotProps={dateField}
            />
            <DatePicker
              label="Hasta"
              value={optin.endDate}
              onChange={(d) => isValidDate(d) && optin.pickEnd(d)}
              minDate={optin.startDate}
              slotProps={dateField}
            />
          </Stack>
        </Collapse>

        {optin.isError && (
          <Alert
            severity="error"
            action={
              <Button
                color="inherit"
                size="small"
                onClick={() => optin.retry()}
              >
                Reintentar
              </Button>
            }
          >
            No se pudieron cargar los resultados de este período.
          </Alert>
        )}

        <StatRow min={180}>
          <StatTile
            label="Registros"
            value={shown(num(optin.total))}
            hint="Clientes que se registraron"
          />
          <StatTile
            label="Con mensaje"
            value={shown(num(optin.sent))}
            hint={
              mode === 'none'
                ? 'La opción elegida no envía'
                : `Recibieron la confirmación${optin.total > 0 ? ` · ${optin.sentRate}%` : ''}`
            }
          />
          <StatTile
            label="Sin mensaje"
            value={shown(num(optin.skipped))}
            hint="No se cobran"
          />
          <StatTile
            label="Costo estimado"
            value={shown(money(optin.cost))}
            hint={`${num(optin.sent)} × $${price}`}
          />
        </StatRow>

        <OptinTrendCard
          months={optin.trend}
          max={optin.trendMax}
        />
      </Stack>
    </LocalizationProvider>
  );
}
