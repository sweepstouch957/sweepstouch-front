'use client';

/**
 * Pestaña Calendario: cada día del período pintado según cuántas campañas con productos salieron
 * (más oscuro = más), con las fechas especiales del calendario de la empresa marcadas, y al lado
 * qué se promocionó la semana de cada fecha. Presentacional.
 */
import type { PromotedDay, PromotedOccasion } from '@/services/promotedProducts.service';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Grid,
  Stack,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import { memo, useMemo } from 'react';
import { dayLong, dayShort, HEAT, num, OCCASION_LABEL, WEEKDAYS } from './constants';

const CELL = 30;
const MAX_MONTHS = 24;

const pad = (n: number) => String(n).padStart(2, '0');

/** Meses "YYYY-MM" entre dos días, ambos incluidos. */
function monthsBetween(from: string, to: string) {
  const out: string[] = [];
  let [y, m] = from.split('-').map(Number);
  const end = to.slice(0, 7);
  while (`${y}-${pad(m)}` <= end && out.length < MAX_MONTHS) {
    out.push(`${y}-${pad(m)}`);
    if (++m > 12) {
      m = 1;
      y++;
    }
  }
  return out;
}

/** Días del mes con los huecos iniciales para que la semana arranque en lunes. */
function monthCells(month: string) {
  const [y, m] = month.split('-').map(Number);
  const offset = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
  const total = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return [
    ...Array.from({ length: offset }, () => null),
    ...Array.from({ length: total }, (_, i) => `${month}-${pad(i + 1)}`),
  ];
}

const monthTitle = (month: string) =>
  new Date(`${month}-15T12:00:00Z`).toLocaleDateString('es', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

function DayTooltip({
  date,
  day,
  occasions,
}: {
  date: string;
  day?: PromotedDay;
  occasions?: PromotedOccasion[];
}) {
  return (
    <Box sx={{ p: 0.25 }}>
      <Typography sx={{ fontSize: 12, fontWeight: 700, textTransform: 'capitalize' }}>
        {dayLong(date)}
      </Typography>
      {occasions?.map((o) => (
        <Typography
          key={o.title}
          sx={{ fontSize: 12 }}
        >
          ★ {o.title}
        </Typography>
      ))}
      <Typography sx={{ fontSize: 12, mt: 0.25 }}>
        {day ? `${num(day.campaigns)} campañas con productos` : 'Sin campañas con productos'}
      </Typography>
      {day?.top.map((name, i) => (
        <Typography
          key={name}
          sx={{ fontSize: 11, opacity: 0.85 }}
        >
          {i + 1}. {name}
        </Typography>
      ))}
    </Box>
  );
}

function OccasionCard({
  occasion,
  onPickRange,
}: {
  occasion: PromotedOccasion;
  onPickRange: (from: string, to: string) => void;
}) {
  const o = occasion;
  return (
    <Box
      sx={{
        py: 1.5,
        borderBottom: '1px solid',
        borderColor: 'divider',
        '&:last-of-type': { borderBottom: 0 },
      }}
    >
      <Stack
        direction="row"
        alignItems="baseline"
        gap={1}
        flexWrap="wrap"
      >
        <Typography sx={{ fontSize: 14, fontWeight: 800 }}>{o.title}</Typography>
        <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
          {dayShort(o.date)} · {OCCASION_LABEL[o.type] || o.type}
        </Typography>
      </Stack>
      {o.campaigns === 0 ? (
        <Typography sx={{ fontSize: 12, color: 'text.secondary', mt: 0.5 }}>
          Aún sin campañas en esa semana.
        </Typography>
      ) : (
        <>
          <Typography sx={{ fontSize: 12, color: 'text.secondary', mt: 0.25 }}>
            {num(o.campaigns)} campañas del {dayShort(o.from)} al {dayShort(o.date)}
          </Typography>
          {o.featured.length > 0 && (
            <Box sx={{ mt: 0.75 }}>
              <Typography
                sx={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: 'text.secondary',
                  textTransform: 'uppercase',
                  letterSpacing: 0.5,
                }}
              >
                Lo distintivo de la fecha
              </Typography>
              <Stack
                direction="row"
                flexWrap="wrap"
                gap={0.5}
                sx={{ mt: 0.5 }}
              >
                {o.featured.map((f) => (
                  <Tooltip
                    key={f.name}
                    title={`Salió en ${num(f.campaigns)} campañas esa semana: ${
                      f.lift
                    } veces más de lo normal`}
                  >
                    <Chip
                      size="small"
                      color="primary"
                      variant="outlined"
                      label={`${f.name} ×${f.lift}`}
                      sx={{ fontSize: 11 }}
                    />
                  </Tooltip>
                ))}
              </Stack>
            </Box>
          )}
          <Typography sx={{ fontSize: 12, mt: 0.75 }}>
            <b>Lo más promocionado:</b>{' '}
            {o.top.map((t) => `${t.name} (${num(t.campaigns)})`).join(', ')}
          </Typography>
          <Button
            size="small"
            sx={{ mt: 0.5, ml: -0.5 }}
            onClick={() => onPickRange(o.from, o.date)}
          >
            Ver esa semana
          </Button>
        </>
      )}
    </Box>
  );
}

function PromotedProductsCalendar({
  days,
  occasions,
  from,
  to,
  onPickRange,
}: {
  days: PromotedDay[];
  occasions: PromotedOccasion[];
  from: string;
  to: string;
  onPickRange: (from: string, to: string) => void;
}) {
  const theme = useTheme();
  const ramp = HEAT[theme.palette.mode === 'dark' ? 'dark' : 'light'];
  const byDate = useMemo(() => new Map(days.map((d) => [d.date, d])), [days]);
  const occasionsByDate = useMemo(() => {
    const m = new Map<string, PromotedOccasion[]>();
    for (const o of occasions) m.set(o.date, [...(m.get(o.date) || []), o]);
    return m;
  }, [occasions]);
  const max = useMemo(() => Math.max(1, ...days.map((d) => d.campaigns)), [days]);
  const months = useMemo(() => monthsBetween(from, to), [from, to]);
  const step = (campaigns: number) =>
    ramp[Math.min(ramp.length - 1, Math.ceil((campaigns / max) * ramp.length) - 1)];

  return (
    <Grid
      container
      spacing={2}
    >
      <Grid
        item
        xs={12}
        lg={8}
      >
        <Card
          variant="outlined"
          sx={{ borderRadius: 3 }}
        >
          <CardContent>
            <Stack
              direction="row"
              alignItems="center"
              flexWrap="wrap"
              gap={2}
              sx={{ mb: 2 }}
            >
              <Box sx={{ flex: 1, minWidth: 200 }}>
                <Typography
                  variant="subtitle1"
                  fontWeight={700}
                >
                  Calendario de promoción
                </Typography>
                <Typography
                  variant="caption"
                  color="text.secondary"
                >
                  Campañas con productos por día (hora de Nueva York). Pasa el mouse por un día para
                  ver el detalle.
                </Typography>
              </Box>
              <Stack
                direction="row"
                alignItems="center"
                gap={0.5}
              >
                <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>Menos</Typography>
                {ramp.map((r) => (
                  <Box
                    key={r.bg}
                    sx={{ width: 14, height: 14, borderRadius: 0.5, bgcolor: r.bg }}
                  />
                ))}
                <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>
                  Más (máx. {num(max)}/día)
                </Typography>
                <Box
                  sx={{
                    width: 14,
                    height: 14,
                    borderRadius: 0.5,
                    border: '2px solid',
                    borderColor: 'text.primary',
                    ml: 1.5,
                  }}
                />
                <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>
                  Fecha especial
                </Typography>
              </Stack>
            </Stack>

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: `repeat(auto-fill, minmax(${CELL * 7 + 12}px, 1fr))`,
                gap: 2.5,
              }}
            >
              {months.map((month) => (
                <Box key={month}>
                  <Typography
                    sx={{ fontSize: 13, fontWeight: 700, textTransform: 'capitalize', mb: 0.5 }}
                  >
                    {monthTitle(month)}
                  </Typography>
                  <Box
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: `repeat(7, ${CELL}px)`,
                      gap: '2px',
                    }}
                  >
                    {WEEKDAYS.map((w) => (
                      <Typography
                        key={w}
                        sx={{ fontSize: 10, color: 'text.secondary', textAlign: 'center' }}
                      >
                        {w[0]}
                      </Typography>
                    ))}
                    {monthCells(month).map((date, i) => {
                      if (!date) return <Box key={`gap-${i}`} />;
                      const day = byDate.get(date);
                      const special = occasionsByDate.get(date);
                      const inRange = date >= from && date <= to;
                      const color = day ? step(day.campaigns) : null;
                      return (
                        <Tooltip
                          key={date}
                          arrow
                          title={
                            <DayTooltip
                              date={date}
                              day={day}
                              occasions={special}
                            />
                          }
                        >
                          <Box
                            sx={{
                              width: CELL,
                              height: CELL,
                              borderRadius: 0.75,
                              display: 'grid',
                              placeItems: 'center',
                              fontSize: 11,
                              fontWeight: special ? 800 : 500,
                              bgcolor: color?.bg ?? 'action.hover',
                              color: color?.ink ?? 'text.secondary',
                              opacity: inRange ? 1 : 0.35,
                              outline: special ? '2px solid' : 'none',
                              outlineColor: 'text.primary',
                              outlineOffset: '-2px',
                              cursor: 'default',
                            }}
                          >
                            {Number(date.slice(8))}
                          </Box>
                        </Tooltip>
                      );
                    })}
                  </Box>
                </Box>
              ))}
            </Box>
          </CardContent>
        </Card>
      </Grid>

      <Grid
        item
        xs={12}
        lg={4}
      >
        <Card
          variant="outlined"
          sx={{ borderRadius: 3, height: '100%' }}
        >
          <CardContent>
            <Typography
              variant="subtitle1"
              fontWeight={700}
            >
              Fechas especiales
            </Typography>
            <Typography
              variant="caption"
              color="text.secondary"
            >
              Qué se promocionó la semana de cada fecha. Las fechas salen del calendario de la
              empresa.
            </Typography>
            <Box sx={{ mt: 1, maxHeight: 900, overflowY: 'auto', pr: 0.5 }}>
              {occasions.length === 0 && (
                <Typography
                  sx={{ fontSize: 13, color: 'text.secondary', py: 3, textAlign: 'center' }}
                >
                  No hay fechas especiales cargadas en este período.
                </Typography>
              )}
              {occasions.map((o) => (
                <OccasionCard
                  key={`${o.date}-${o.title}`}
                  occasion={o}
                  onPickRange={onPickRange}
                />
              ))}
            </Box>
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  );
}

export default memo(PromotedProductsCalendar);
