'use client';

import { alpha, Box, Chip, Typography } from '@mui/material';
import { nyTime } from '../form/nyTime';
import { hasDateRange, rangeLabel, type QuickSource } from './quick-campaign-domain';
import { useQuickDraft } from './use-quick-campaign';

const dayLabel = (d: Date) =>
  d.toLocaleDateString('es', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

/** Paso 3: lo que va a salir, antes de crear. */
export default function QuickSummaryStep({
  last,
  totalAudience,
  sender,
}: {
  last: QuickSource | null;
  totalAudience: number;
  /** Número o short code por el que sale. */
  sender: string;
}) {
  const { values, content, image } = useQuickDraft(last);
  const { startDate, endDate, yearOn, year } = values;

  const rows: [string, string][] = [
    ['Inicio', startDate ? `${nyTime(startDate)} (hora NY)` : '--'],
    ['Fin', endDate ? dayLabel(endDate) : '--'],
    [
      'Rango en el texto',
      hasDateRange(last?.content ?? '')
        ? rangeLabel(startDate, endDate, yearOn ? year : null)
        : 'El texto no trae fechas',
    ],
    ['Tipo', image ? 'MMS' : 'SMS'],
    ['Audiencia', `${totalAudience.toLocaleString()} clientes`],
    ['Número', sender],
  ];

  return (
    <>
      <Box>
        <Typography
          variant="subtitle2"
          fontWeight={700}
          mb={0.5}
        >
          Resumen
        </Typography>
        <Typography
          variant="caption"
          color="text.disabled"
        >
          Revisa antes de crear.
        </Typography>
      </Box>
      <Box sx={{ borderRadius: 2, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
        {rows.map(([label, value], i) => (
          <Box
            key={label}
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 2,
              px: 2,
              py: 1,
              bgcolor: (t) =>
                i % 2
                  ? alpha(t.palette.text.primary, t.palette.mode === 'dark' ? 0.02 : 0.016)
                  : 'transparent',
            }}
          >
            <Typography
              variant="caption"
              color="text.secondary"
            >
              {label}
            </Typography>
            <Typography
              variant="caption"
              fontWeight={700}
              textAlign="right"
            >
              {value}
            </Typography>
          </Box>
        ))}
      </Box>
      <Box
        sx={{
          p: 1.5,
          borderRadius: 2,
          border: '1px solid',
          borderColor: 'divider',
          fontFamily: 'monospace',
          fontSize: 11,
          lineHeight: 1.7,
          color: 'text.secondary',
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
          maxHeight: 100,
          overflowY: 'auto',
          bgcolor: 'background.default',
        }}
      >
        {content || '(sin texto)'}
      </Box>
      <Chip
        label={`${content.length} caracteres`}
        size="small"
        variant="outlined"
        color={content.length > 160 ? 'warning' : 'default'}
      />
    </>
  );
}
