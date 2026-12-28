'use client';

import {
  kitButton,
  PanelCard,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import {
  CardHead,
  noteSx,
} from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import { useStoreSearch } from '@/hooks/fetching/stores/useStoreSearch';
import type {
  AudienceExperimentConfig,
  SaveAudienceExperimentDto,
} from '@/services/audienceExperiment.service';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Autocomplete,
  Box,
  Button,
  Chip,
  CircularProgress,
  FormControlLabel,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  refillSettingsSchema,
  settingsDefaults,
  toSaveDto,
  type RefillSettingsValues,
} from './refill-model';

type Props = {
  config: AudienceExperimentConfig;
  saving: boolean;
  onSubmit: (dto: SaveAudienceExperimentDto) => void;
};

/** Los ajustes del relleno: encendido, de qué tiendas salen los clientes y a qué ritmo. */
export default function RefillSettings({ config, saving, onSubmit }: Props) {
  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RefillSettingsValues>({
    resolver: zodResolver(refillSettingsSchema),
    defaultValues: settingsDefaults(config),
  });
  const [term, setTerm] = useState('');
  // Los clientes salen de tiendas dadas de baja (active:false → estado "cancelled" en /store/filter).
  const { options, loading, needsMoreChars } = useStoreSearch(term, { status: 'cancelled' });

  const { ref: thresholdRef, ...threshold } = register('threshold', { valueAsNumber: true });
  const { ref: extraRef, ...extra } = register('extraPct', { valueAsNumber: true });
  const { ref: startRef, ...start } = register('startDate');

  return (
    <PanelCard aria-label="Ajustes del relleno">
      <CardHead
        title="Ajustes"
        hint="Enciende o apaga el relleno, elige de qué tiendas salen los clientes y a qué ritmo se reponen."
      />
      <Box
        component="form"
        noValidate
        onSubmit={handleSubmit((values) => onSubmit(toSaveDto(values)))}
        sx={{ p: 2.25, display: 'flex', flexDirection: 'column', gap: 2 }}
      >
        <Controller
          name="active"
          control={control}
          render={({ field }) => (
            <FormControlLabel
              sx={{ m: 0, gap: 1, alignItems: 'center' }}
              control={
                <Switch
                  checked={field.value}
                  onChange={(e) => field.onChange(e.target.checked)}
                />
              }
              label={
                <Typography sx={{ fontSize: 14, fontWeight: 600 }}>
                  {field.value
                    ? 'Encendido: cada día se repone solo lo que toca'
                    : 'Apagado: no se repone nada'}
                </Typography>
              }
            />
          )}
        />

        <Controller
          name="sources"
          control={control}
          render={({ field, fieldState }) => (
            <Autocomplete
              multiple
              size="small"
              options={options.map((store) => ({ _id: store._id, name: store.name }))}
              loading={loading}
              value={field.value}
              onChange={(_, value) => field.onChange(value)}
              inputValue={term}
              onInputChange={(_, value, reason) => reason !== 'reset' && setTerm(value)}
              filterOptions={(found) => found}
              getOptionLabel={(store) => store.name || ''}
              isOptionEqualToValue={(a, b) => a._id === b._id}
              noOptionsText={
                needsMoreChars
                  ? 'Escribe al menos 2 letras…'
                  : 'No se encontró ninguna tienda inactiva'
              }
              loadingText="Buscando…"
              clearText="Quitar todas"
              openText="Abrir la lista"
              closeText="Cerrar la lista"
              renderTags={(value, getTagProps) =>
                value.map((store, index) => (
                  <Chip
                    {...getTagProps({ index })}
                    key={store._id}
                    size="small"
                    label={store.name}
                  />
                ))
              }
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Tiendas de origen"
                  placeholder="Escribe el nombre de una tienda inactiva"
                  error={Boolean(fieldState.error)}
                  helperText={
                    fieldState.error?.message ||
                    'De aquí salen los clientes. Sólo aparecen tiendas inactivas y se toma la misma cantidad de cada una.'
                  }
                  InputProps={{
                    ...params.InputProps,
                    endAdornment: (
                      <>
                        {loading ? <CircularProgress size={16} /> : null}
                        {params.InputProps.endAdornment}
                      </>
                    ),
                  }}
                />
              )}
            />
          )}
        />

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))',
            gap: 1.5,
          }}
        >
          <TextField
            {...threshold}
            inputRef={thresholdRef}
            type="number"
            size="small"
            label="Tamaño máximo de la tienda"
            error={Boolean(errors.threshold)}
            helperText={
              errors.threshold?.message ||
              'Sólo reciben relleno las tiendas con menos números que esta cantidad.'
            }
          />
          <TextField
            {...extra}
            inputRef={extraRef}
            type="number"
            size="small"
            label="Porcentaje extra"
            error={Boolean(errors.extraPct)}
            helperText={
              errors.extraPct?.message ||
              'Ejemplo: si perdió 500 y el extra es 2, se le reponen 510.'
            }
          />
          <TextField
            {...start}
            inputRef={startRef}
            type="date"
            size="small"
            label="Contar desde"
            InputLabelProps={{ shrink: true }}
            error={Boolean(errors.startDate)}
            helperText={
              errors.startDate?.message || 'Lo que se perdió antes de ese día no se repone.'
            }
          />
        </Box>

        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5 }}>
          <Typography sx={{ flex: '1 1 220px', ...noteSx }}>
            Nada cambia hasta que guardes.
          </Typography>
          <Button
            type="submit"
            disabled={saving}
            sx={kitButton.primary}
          >
            {saving ? 'Guardando…' : 'Guardar ajustes'}
          </Button>
        </Box>
      </Box>
    </PanelCard>
  );
}
