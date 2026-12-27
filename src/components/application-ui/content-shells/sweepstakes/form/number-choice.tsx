'use client';

import { FilterPill } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { Box, InputAdornment, TextField } from '@mui/material';
import { useState } from 'react';
import { inputSx } from './question';

type Value = number | '';

/** Los valores de siempre con palabras y, si hace falta otro, el número a mano. */
export default function NumberChoice({
  value,
  onChange,
  options,
  unit,
  customLabel,
}: {
  value: Value;
  onChange: (value: Value) => void;
  options: ReadonlyArray<{ value: Value; label: string }>;
  /** Qué se está contando: "veces", "minutos". */
  unit: string;
  customLabel: string;
}) {
  const [picked, setPicked] = useState(false);
  const custom = picked || !options.some((o) => o.value === value);

  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 0.75 }}>
      {options.map((option) => (
        <FilterPill
          key={option.label}
          label={option.label}
          active={!custom && option.value === value}
          onClick={() => {
            setPicked(false);
            onChange(option.value);
          }}
        />
      ))}
      <FilterPill
        label="Otro"
        active={custom}
        onClick={() => setPicked(true)}
      />
      {custom && (
        <TextField
          type="number"
          size="small"
          value={value}
          onChange={(e) => onChange(e.target.value === '' ? '' : Math.max(0, Number(e.target.value) || 0))}
          inputProps={{ min: 0, 'aria-label': customLabel }}
          InputProps={{ endAdornment: <InputAdornment position="end">{unit}</InputAdornment> }}
          sx={{ ...inputSx, width: 170 }}
        />
      )}
    </Box>
  );
}
