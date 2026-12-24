'use client';

import * as React from 'react';
import ArrowBackIosNewIcon from '@mui/icons-material/ArrowBackIosNew';
import ArrowForwardIosIcon from '@mui/icons-material/ArrowForwardIos';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import { Button, IconButton, Popover, Stack, Tooltip, useTheme } from '@mui/material';
import { es } from 'date-fns/locale';
import { DateRange } from 'react-date-range';
import 'react-date-range/dist/styles.css';
import 'react-date-range/dist/theme/default.css';
import { currentWeekEnd, fromYMD, shiftRange, toYMD, type YmdRange } from '@/utils/ymd-range';
import { kitButton } from '../../panel-kit';
import { formatPeriod } from './period';

interface Props {
  value: YmdRange;
  onChange: (range: YmdRange) => void;
  /** Primer día con datos, 'YYYY-MM-DD'. */
  minDate: string;
}

const arrowSx = {
  width: 40,
  height: 40,
  borderRadius: '12px',
  border: '1px solid',
  borderColor: 'divider',
  bgcolor: 'background.paper',
  fontSize: 14,
} as const;

/** Calendario del popover. Se monta al abrir, así arranca siempre con el rango aplicado. */
function RangePicker({
  initial,
  min,
  max,
  onApply,
  onCancel,
}: {
  initial: YmdRange;
  min: Date;
  max: Date;
  onApply: (range: YmdRange) => void;
  onCancel: () => void;
}) {
  const theme = useTheme();
  const [selection, setSelection] = React.useState({
    startDate: fromYMD(initial.start),
    endDate: fromYMD(initial.end),
    key: 'selection',
  });

  return (
    <>
      <DateRange
        ranges={[selection]}
        onChange={(ranges: { selection: typeof selection }) => setSelection(ranges.selection)}
        moveRangeOnFirstSelection={false}
        showDateDisplay={false}
        weekdayDisplayFormat="EEEEEE"
        minDate={min}
        maxDate={max}
        locale={es}
        rangeColors={[theme.palette.primary.main]}
      />
      <Stack
        direction="row"
        justifyContent="flex-end"
        gap={1}
        sx={{ pt: 1 }}
      >
        <Button
          sx={kitButton.outline}
          onClick={onCancel}
        >
          Cancelar
        </Button>
        <Button
          sx={kitButton.primary}
          onClick={() => onApply({ start: toYMD(selection.startDate), end: toYMD(selection.endDate) })}
        >
          Aplicar rango
        </Button>
      </Stack>
    </>
  );
}

/** «Otro rango»: período anterior / siguiente y calendario, sin salirse de los días con datos. */
export function DateRangeControl({ value, onChange, minDate }: Props) {
  const [anchorEl, setAnchorEl] = React.useState<HTMLElement | null>(null);
  const bounds = { min: fromYMD(minDate), max: currentWeekEnd() };
  const previous = shiftRange(value, -1, bounds);
  const next = shiftRange(value, 1, bounds);
  const close = () => setAnchorEl(null);

  return (
    <Stack
      direction="row"
      alignItems="center"
      gap={0.75}
    >
      <Tooltip title="Período anterior">
        <span>
          <IconButton
            aria-label="Período anterior"
            disabled={!previous}
            onClick={() => previous && onChange(previous)}
            sx={arrowSx}
          >
            <ArrowBackIosNewIcon fontSize="inherit" />
          </IconButton>
        </span>
      </Tooltip>
      <Button
        startIcon={<CalendarTodayIcon sx={{ fontSize: 16 }} />}
        onClick={(e) => setAnchorEl(e.currentTarget)}
        aria-label={`Elegir fechas. Ahora: ${formatPeriod(value)}`}
        sx={kitButton.outline}
      >
        {formatPeriod(value)}
      </Button>
      <Tooltip title="Período siguiente">
        <span>
          <IconButton
            aria-label="Período siguiente"
            disabled={!next}
            onClick={() => next && onChange(next)}
            sx={arrowSx}
          >
            <ArrowForwardIosIcon fontSize="inherit" />
          </IconButton>
        </span>
      </Tooltip>

      <Popover
        open={Boolean(anchorEl)}
        anchorEl={anchorEl}
        onClose={close}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        slotProps={{ paper: { sx: { borderRadius: 2, p: 1.5 } } }}
      >
        {anchorEl && (
          <RangePicker
            initial={value}
            min={bounds.min}
            max={bounds.max}
            onApply={(range) => {
              onChange(range);
              close();
            }}
            onCancel={close}
          />
        )}
      </Popover>
    </Stack>
  );
}
