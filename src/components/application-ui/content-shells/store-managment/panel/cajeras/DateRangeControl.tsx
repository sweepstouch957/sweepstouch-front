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
import { currentWeekEnd, formatRangeLabel, fromYMD, shiftRange, toYMD, type YmdRange } from '@/utils/ymd-range';

interface Props {
  value: YmdRange;
  onChange: (range: YmdRange) => void;
  /** Primer día con datos, 'YYYY-MM-DD'. */
  minDate: string;
}

/** Calendario del popover. Se monta al abrir, así arranca siempre con el rango aplicado. */
function RangePicker({
  initial, min, max, onApply, onCancel,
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
      <Stack direction="row"
justifyContent="flex-end"
gap={1}
sx={{ pt: 1 }}>
        <Button size="small"
onClick={onCancel}>
          Cancelar
        </Button>
        <Button
          size="small"
          variant="contained"
          onClick={() => onApply({ start: toYMD(selection.startDate), end: toYMD(selection.endDate) })}
        >
          Aplicar rango
        </Button>
      </Stack>
    </>
  );
}

/** Rango de fechas del panel: período anterior / siguiente y calendario, sin salirse de los días con datos. */
export function DateRangeControl({ value, onChange, minDate }: Props) {
  const [anchorEl, setAnchorEl] = React.useState<HTMLElement | null>(null);
  const bounds = { min: fromYMD(minDate), max: currentWeekEnd() };
  const previous = shiftRange(value, -1, bounds);
  const next = shiftRange(value, 1, bounds);
  const close = () => setAnchorEl(null);

  return (
    <Stack direction="row"
alignItems="center"
gap={0.5}>
      <Tooltip title="Período anterior">
        <span>
          <IconButton
            size="small"
            aria-label="Período anterior"
            disabled={!previous}
            onClick={() => previous && onChange(previous)}
          >
            <ArrowBackIosNewIcon fontSize="inherit" />
          </IconButton>
        </span>
      </Tooltip>
      <Button
        size="small"
        variant="outlined"
        startIcon={<CalendarTodayIcon fontSize="inherit" />}
        onClick={(e) => setAnchorEl(e.currentTarget)}
        sx={{ fontWeight: 700, textTransform: 'none' }}
      >
        {formatRangeLabel(value)}
      </Button>
      <Tooltip title="Período siguiente">
        <span>
          <IconButton
            size="small"
            aria-label="Período siguiente"
            disabled={!next}
            onClick={() => next && onChange(next)}
          >
            <ArrowForwardIosIcon fontSize="inherit" />
          </IconButton>
        </span>
      </Tooltip>

      <Popover
        open={Boolean(anchorEl)}
        anchorEl={anchorEl}
        onClose={close}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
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
