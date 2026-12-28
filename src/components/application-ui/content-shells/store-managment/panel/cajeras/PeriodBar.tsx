'use client';

import { Box, Stack, Typography } from '@mui/material';
import type { YmdRange } from '@/utils/ymd-range';
import { Segmented } from '../../panel-kit';
import { DateRangeControl } from './DateRangeControl';
import { FIRST_DAY_WITH_DATA, formatPeriod, PERIOD_OPTIONS, type PeriodPreset } from './period';

interface Props {
  preset: PeriodPreset;
  range: YmdRange;
  choosePreset: (preset: PeriodPreset) => void;
  setCustomRange: (range: YmdRange) => void;
}

/** Período de la sección. Con «Otro rango» aparecen las flechas y el calendario. */
export function PeriodBar({ preset, range, choosePreset, setCustomRange }: Props) {
  const custom = preset === 'custom';
  return (
    <Stack
      direction="row"
      flexWrap="wrap"
      alignItems="center"
      gap={1.25}
    >
      <Segmented<PeriodPreset>
        value={preset}
        onChange={choosePreset}
        options={PERIOD_OPTIONS}
        ariaLabel="Período"
      />
      {custom && (
        <DateRangeControl
          value={range}
          onChange={setCustomRange}
          minDate={FIRST_DAY_WITH_DATA}
        />
      )}
      <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
        {!custom && (
          <>
            <Box
              component="span"
              sx={{ fontWeight: 700, color: 'text.primary' }}
            >
              {formatPeriod(range)}
            </Box>
            {' · '}
          </>
        )}
        {custom ? 'El' : 'el'} mismo período aplica a las tres pestañas.
      </Typography>
    </Stack>
  );
}
