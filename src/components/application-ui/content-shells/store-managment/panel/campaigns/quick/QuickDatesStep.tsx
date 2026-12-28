'use client';

import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import {
  Alert,
  alpha,
  Box,
  Stack,
  Switch,
  TextField,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import { DatePicker, DateTimePicker } from '@mui/x-date-pickers';
import type { ReactNode } from 'react';
import { Controller, useFormContext, useWatch } from 'react-hook-form';
import { nyTime } from '../form/nyTime';
import {
  hasDateRange,
  MAX_YEAR,
  MIN_YEAR,
  rangeLabel,
  type QuickCampaignValues,
  type QuickSource,
} from './quick-campaign-domain';

const fieldSx = { '& .MuiOutlinedInput-root': { borderRadius: 1.5 } };

/** Paso 1: cuándo sale y hasta qué día vale. Las fechas del texto se cambian solas. */
export default function QuickDatesStep({
  last,
  notes,
}: {
  last: QuickSource | null;
  /** Lo que la campaña rápida no copia de la última (quickSourceNotes). */
  notes: string[];
}) {
  const { control } = useFormContext<QuickCampaignValues>();
  const baseContent = last?.content ?? '';
  const withRange = hasDateRange(baseContent);

  return (
    <>
      {notes.map((note) => (
        <Alert
          key={note}
          severity="warning"
          sx={{ borderRadius: 2, py: 0.5 }}
        >
          {note}
        </Alert>
      ))}

      <FieldBlock label="Inicio (fecha y hora)">
        <Controller
          name="startDate"
          control={control}
          render={({ field, fieldState }) => (
            <DateTimePicker
              value={field.value}
              onChange={field.onChange}
              inputRef={field.ref}
              disablePast
              sx={{ width: '100%' }}
              slotProps={{
                textField: {
                  size: 'small',
                  sx: fieldSx,
                  onBlur: field.onBlur,
                  error: !!fieldState.error,
                  helperText:
                    fieldState.error?.message ||
                    (field.value ? `= ${nyTime(field.value)} hora de Nueva York` : ''),
                },
              }}
            />
          )}
        />
      </FieldBlock>

      <FieldBlock label="Fin (validez)">
        <Controller
          name="endDate"
          control={control}
          render={({ field, fieldState }) => (
            <DatePicker
              value={field.value}
              onChange={field.onChange}
              inputRef={field.ref}
              sx={{ width: '100%' }}
              slotProps={{
                textField: {
                  size: 'small',
                  sx: fieldSx,
                  onBlur: field.onBlur,
                  error: !!fieldState.error,
                  helperText: fieldState.error?.message,
                },
              }}
            />
          )}
        />
      </FieldBlock>

      {baseContent &&
        (withRange ? (
          <RangeBadge />
        ) : (
          <Alert
            severity="warning"
            sx={{ borderRadius: 2, py: 0.5 }}
          >
            El texto de la última campaña no trae un rango de fechas como 12/5–12/11: saldrá tal
            cual, sin las fechas nuevas.
          </Alert>
        ))}

      <YearToggle />

      {baseContent && (
        <Box
          sx={{
            px: 2,
            py: 1.5,
            borderRadius: 2,
            border: '1px dashed',
            borderColor: 'divider',
            bgcolor: 'background.default',
          }}
        >
          <Typography
            variant="caption"
            color="text.disabled"
            fontWeight={700}
            sx={{ textTransform: 'uppercase', letterSpacing: 0.7 }}
          >
            Texto base{last?.title ? ` · ${last.title}` : ''}
          </Typography>
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{
              display: 'block',
              mt: 0.75,
              fontFamily: 'monospace',
              fontSize: 10.5,
              lineHeight: 1.6,
            }}
          >
            {baseContent.length > 110 ? `${baseContent.slice(0, 110)}…` : baseContent}
          </Typography>
        </Box>
      )}
    </>
  );
}

/** El rango que va a quedar escrito en el mensaje. */
function RangeBadge() {
  const theme = useTheme();
  const { control } = useFormContext<QuickCampaignValues>();
  const [startDate, endDate, yearOn, year] = useWatch({
    control,
    name: ['startDate', 'endDate', 'yearOn', 'year'],
  });
  if (!startDate || !endDate) return null;
  const isDark = theme.palette.mode === 'dark';

  return (
    <Box
      sx={{
        px: 2,
        py: 1.5,
        borderRadius: 2,
        bgcolor: alpha(theme.palette.success.main, isDark ? 0.1 : 0.06),
        border: `1px solid ${alpha(theme.palette.success.main, 0.2)}`,
      }}
    >
      <Stack
        direction="row"
        alignItems="center"
        spacing={1}
      >
        <CheckRoundedIcon sx={{ color: 'success.main', fontSize: 15 }} />
        <Typography
          variant="body2"
          fontWeight={500}
        >
          Rango en el texto:&nbsp;
          <Box
            component="span"
            sx={{ fontFamily: 'monospace', fontWeight: 800, color: 'success.main', fontSize: 14 }}
          >
            {rangeLabel(startDate, endDate, yearOn ? year : null)}
          </Box>
        </Typography>
      </Stack>
    </Box>
  );
}

/** Cambiar también el año de 4 dígitos que traiga el texto. */
function YearToggle() {
  const { control } = useFormContext<QuickCampaignValues>();
  const yearOn = useWatch({ control, name: 'yearOn' });

  return (
    <Box
      sx={{
        px: 2,
        py: 1.5,
        borderRadius: 2,
        bgcolor: 'background.paper',
        border: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
      >
        <Stack
          direction="row"
          alignItems="center"
          spacing={0.75}
        >
          <Typography variant="body2">Cambiar el año en el texto</Typography>
          <Tooltip title="Reemplaza el año de 4 dígitos automáticamente (ej. 2025 → 2026)">
            <InfoOutlinedIcon sx={{ fontSize: 14, color: 'text.disabled' }} />
          </Tooltip>
        </Stack>
        <Controller
          name="yearOn"
          control={control}
          render={({ field }) => (
            <Switch
              size="small"
              checked={field.value}
              onChange={(e) => field.onChange(e.target.checked)}
              inputProps={{ 'aria-label': 'Cambiar el año en el texto' }}
            />
          )}
        />
      </Stack>
      {yearOn && (
        <Box mt={1.5}>
          <Controller
            name="year"
            control={control}
            render={({ field }) => (
              <TextField
                type="number"
                label="Año"
                value={field.value}
                // Sólo se acepta un año válido: a medio escribir se conserva el anterior.
                onChange={(e) => {
                  const v = parseInt(e.target.value, 10);
                  if (!Number.isNaN(v) && v >= MIN_YEAR && v <= MAX_YEAR) field.onChange(v);
                }}
                inputProps={{ min: MIN_YEAR, max: MAX_YEAR }}
                size="small"
                fullWidth
                sx={fieldSx}
              />
            )}
          />
        </Box>
      )}
    </Box>
  );
}

function FieldBlock({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Box>
      <Typography
        variant="caption"
        fontWeight={600}
        color="text.secondary"
        sx={{
          display: 'block',
          mb: 0.75,
          textTransform: 'uppercase',
          letterSpacing: 0.7,
          fontSize: 10.5,
        }}
      >
        {label}
      </Typography>
      {children}
    </Box>
  );
}
