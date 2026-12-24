'use client';

import { Autocomplete, Box, TextField, Typography } from '@mui/material';

export type SwOption = { id?: string; _id?: string; name: string; startDate?: string; endDate?: string };

const norm = (v: string) => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export const formatSweepstakeDate = (d?: string) => (d ? new Date(d).toLocaleDateString() : '');
export const sweepstakeId = (sw: SwOption) => sw.id || sw._id || '';

interface Props {
  options: SwOption[];
  value: string;
  onChange: (id: string) => void;
  excludeId?: string;
  placeholder: string;
  width: number | string;
  disabled?: boolean;
  /** Id del campo, para enlazarlo con una etiqueta visible (`htmlFor`). */
  id?: string;
}

/** Buscador de sorteos: escribe parte del nombre (sin importar acentos/mayúsculas) o una fecha. */
export function SweepstakePicker({
  options,
  value,
  onChange,
  excludeId,
  placeholder,
  width,
  disabled,
  id,
}: Props) {
  const list = (options || []).filter((o) => sweepstakeId(o) && sweepstakeId(o) !== excludeId);
  return (
    <Autocomplete
      id={id}
      size="small"
      disabled={disabled}
      options={list}
      value={list.find((o) => sweepstakeId(o) === value) || null}
      onChange={(_, o) => onChange(o ? sweepstakeId(o) : '')}
      getOptionLabel={(o) => o.name || ''}
      isOptionEqualToValue={(a, b) => sweepstakeId(a) === sweepstakeId(b)}
      filterOptions={(opts, { inputValue }) => {
        const words = norm(inputValue).split(/\s+/).filter(Boolean);
        if (!words.length) return opts;
        return opts.filter((o) => {
          const hay = norm(`${o.name} ${formatSweepstakeDate(o.startDate)} ${formatSweepstakeDate(o.endDate)}`);
          return words.every((w) => hay.includes(w));
        });
      }}
      renderOption={(props, o) => (
        <li {...props}
key={sweepstakeId(o)}>
          <Box>
            <Typography variant="body2"
fontWeight={600}>
              {o.name}
            </Typography>
            {o.startDate && (
              <Typography variant="caption"
color="text.secondary">
                {formatSweepstakeDate(o.startDate)} – {formatSweepstakeDate(o.endDate)}
              </Typography>
            )}
          </Box>
        </li>
      )}
      noOptionsText="Ningún sorteo coincide"
      renderInput={(params) => <TextField {...params}
placeholder={placeholder} />}
      sx={{ width, bgcolor: 'background.paper' }}
    />
  );
}
