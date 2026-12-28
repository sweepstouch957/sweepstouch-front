'use client';

import { Button, Checkbox, FormControlLabel, Popover, Stack, Typography, useTheme } from '@mui/material';
import { format } from 'date-fns';
import { useState } from 'react';
import { DateRange } from 'react-date-range';

type Selection = { startDate: Date; endDate: Date; key: 'selection' };

const today = (): Selection[] => [{ startDate: new Date(), endDate: new Date(), key: 'selection' }];

/**
 * Selector del rango de una pausa. Se monta al abrir, así cada pausa arranca
 * en hoy. Devuelve días de calendario (`YYYY-MM-DD`); sin fin = `null`.
 */
export default function PauseRangePopover({
  anchorEl,
  onClose,
  onApply,
}: {
  anchorEl: HTMLElement;
  onClose: () => void;
  onApply: (startDate: string, endDate: string | null) => void;
}) {
  const theme = useTheme();
  const [range, setRange] = useState<Selection[]>(today);
  const [indefinite, setIndefinite] = useState(false);

  const handleApply = () => {
    const [selection] = range;
    onApply(
      format(selection.startDate, 'yyyy-MM-dd'),
      indefinite ? null : format(selection.endDate, 'yyyy-MM-dd')
    );
    onClose();
  };

  return (
    <Popover
      open
      anchorEl={anchorEl}
      onClose={onClose}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      transformOrigin={{ vertical: 'top', horizontal: 'left' }}
      slotProps={{ paper: { sx: { borderRadius: 2, p: 1.5 } } }}
    >
      <DateRange
        ranges={range}
        onChange={(item) => setRange([item.selection as Selection])}
        moveRangeOnFirstSelection={false}
        rangeColors={[theme.palette.primary.main]}
      />
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        mt={1.5}
        px={1}
      >
        <FormControlLabel
          control={
            <Checkbox
              checked={indefinite}
              onChange={(event) => setIndefinite(event.target.checked)}
              size="small"
            />
          }
          label={
            <Typography
              variant="caption"
              color="text.secondary"
            >
              Sin fecha de fin
            </Typography>
          }
        />
        <Stack
          direction="row"
          spacing={1}
        >
          <Button
            size="small"
            onClick={onClose}
            sx={{ textTransform: 'none' }}
          >
            Cancelar
          </Button>
          <Button
            size="small"
            variant="contained"
            disableElevation
            onClick={handleApply}
            sx={{ fontWeight: 700, textTransform: 'none', borderRadius: 1.5 }}
          >
            Agregar pausa
          </Button>
        </Stack>
      </Stack>
    </Popover>
  );
}
