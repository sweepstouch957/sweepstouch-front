import { Button, Stack, TextField } from '@mui/material';

export default function DateRangeFilter({
  from,
  to,
  onChange,
}: {
  from: string;
  to: string;
  onChange: (from: string, to: string) => void;
}) {
  const invalid = Boolean(from && to && from > to);
  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      gap={1}
      alignItems="flex-start"
    >
      <TextField
        size="small"
        type="date"
        label="Desde"
        value={from}
        InputLabelProps={{ shrink: true }}
        inputProps={{ 'aria-label': 'Fecha desde', max: to || '9999-12-31' }}
        onChange={(event) => onChange(event.target.value, to)}
        sx={{ minWidth: 160 }}
      />
      <TextField
        size="small"
        type="date"
        label="Hasta"
        value={to}
        error={invalid}
        helperText={invalid ? 'El fin debe ser igual o posterior al inicio' : undefined}
        InputLabelProps={{ shrink: true }}
        inputProps={{ 'aria-label': 'Fecha hasta', min: from || '0001-01-01' }}
        onChange={(event) => onChange(from, event.target.value)}
        sx={{ minWidth: 160 }}
      />
      {(from || to) && (
        <Button
          size="small"
          onClick={() => onChange('', '')}
          sx={{ whiteSpace: 'nowrap', mt: 0.5 }}
        >
          Limpiar fechas
        </Button>
      )}
    </Stack>
  );
}
