'use client';

import { Box } from '@mui/material';
import { formatYmd } from '@/utils/ymd-range';

export interface DayTotal {
  /** Día local 'YYYY-MM-DD'. */
  date: string;
  total: number;
}

const BAR_AREA = 150;
const BAR_MAX = 120;

/** Con una semana o menos se nombra el día («lun»); con más, sólo el número. */
const dayLabel = (date: string, short: boolean) => formatYmd(date, short ? 'EEE' : 'd');

/**
 * Barras simples, una por día, con su número encima. Siempre en el rosa de marca.
 * Con muchos días la fila se desliza hacia los lados en vez de apretarse.
 */
export function DayBars({ days, unit }: { days: DayTotal[]; unit: string }) {
  const max = Math.max(1, ...days.map((day) => day.total));
  const short = days.length <= 7;

  return (
    <Box sx={{ overflowX: 'auto' }}>
      <Box
        role="list"
        aria-label={`${unit} por día`}
        sx={{
          display: 'grid',
          gridTemplateColumns: `repeat(${days.length}, minmax(${short ? 0 : 26}px, 1fr))`,
          gap: short ? 1.25 : 0.5,
        }}
      >
        {days.map((day) => (
          <Box
            key={day.date}
            role="listitem"
            aria-label={`${formatYmd(day.date, 'EEEE d MMM')}: ${day.total.toLocaleString('es')}`}
            title={formatYmd(day.date, 'EEEE d MMM yyyy')}
            sx={{ display: 'flex', flexDirection: 'column', gap: 0.75, minWidth: 0 }}
          >
            <Box
              sx={{
                height: BAR_AREA,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-end',
                borderBottom: '1px solid',
                borderColor: 'divider',
              }}
            >
              <Box sx={{ mb: 0.5, fontSize: short ? 13 : 11, fontWeight: 700, textAlign: 'center' }}>
                {day.total > 0 ? day.total.toLocaleString('es') : ''}
              </Box>
              <Box
                sx={{
                  height: Math.round((day.total / max) * BAR_MAX),
                  bgcolor: 'primary.main',
                  borderRadius: '6px 6px 0 0',
                }}
              />
            </Box>
            <Box
              sx={{
                fontSize: short ? 12.5 : 11,
                fontWeight: 600,
                textAlign: 'center',
                color: 'text.secondary',
                textTransform: 'capitalize',
              }}
            >
              {dayLabel(day.date, short)}
            </Box>
          </Box>
        ))}
      </Box>
    </Box>
  );
}
