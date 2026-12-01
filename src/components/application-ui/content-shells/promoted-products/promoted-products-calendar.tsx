'use client';

/**
 * Pestaña Calendario: cada día del período pintado según cuántas campañas con productos salieron
 * (más oscuro = más), con las fechas especiales del calendario de la empresa marcadas, y al lado
 * qué se promocionó la semana de cada fecha. Presentacional.
 *
 * Rendimiento: son ~365 celdas. En vez de un Tooltip por celda hay UN solo globo compartido; las
 * celdas sólo llevan `data-date` y el contenedor escucha el mouse. Los meses están memorizados,
 * así que mover el mouse no vuelve a pintar el calendario.
 */
import type { PromotedDay, PromotedOccasion } from '@/services/promotedProducts.service';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Grid,
  Paper,
  Popper,
  Stack,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import { memo, useCallback, useMemo, useState, type MouseEvent } from 'react';
import { dayLong, dayShort, HEAT, num, OCCASION_LABEL, WEEKDAYS } from './constants';

const CELL = 30;
const MAX_MONTHS = 24;

type HeatStep = { bg: string; ink: string };
type Hover = { date: string; anchor: HTMLElement } | null;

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

/** Un mes. Memorizado: sólo se vuelve a pintar si cambian los datos, no al mover el mouse. */
const MonthGrid = memo(function MonthGrid({
  month,
  from,
  to,
  byDate,
  specialDates,
  stepOf,
}: {
  month: string;
  from: string;
  to: string;
  byDate: Map<string, PromotedDay>;
  specialDates: Set<string>;
  stepOf: (campaigns: number) => HeatStep;
}) {
  const cells = useMemo(() => monthCells(month), [month]);
  return (
    <Box>
      <Typography sx={{ fontSize: 13, fontWeight: 700, textTransform: 'capitalize', mb: 0.5 }}>
        {monthTitle(month)}
      </Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: `repeat(7, ${CELL}px)`, gap: '2px' }}>
        {WEEKDAYS.map((w) => (
          <Typography
            key={w}
            sx={{ fontSize: 10, color: 'text.secondary', textAlign: 'center' }}
          >
            {w[0]}
          </Typography>
        ))}
        {cells.map((date, i) => {
          if (!date) return <span key={`gap-${i}`} />;
          const day = byDate.get(date);
          const step = day ? stepOf(day.campaigns) : null;
          const special = specialDates.has(date);
          return (
            <Box
              key={date}
              data-date={date}
              sx={{
                width: CELL,
                height: CELL,
                borderRadius: 0.75,
                display: 'grid',
                placeItems: 'center',
                fontSize: 11,
                fontWeight: special ? 800 : 500,
                bgcolor: step?.bg ?? 'action.hover',
                color: step?.ink ?? 'text.secondary',
                opacity: date >= from && date <= to ? 1 : 0.35,
                outline: special ? '2px solid' : 'none',
                outlineColor: 'text.primary',
                outlineOffset: '-2px',
                cursor: 'default',
              }}
            >
              {Number(date.slice(8))}
            </Box>
          );
        })}
      </Box>
    </Box>
  );
});

function DayDetail({
  date,
  day,
  occasions,
}: {
  date: string;
  day?: PromotedDay;
  occasions?: PromotedOccasion[];
}) {
  return (
    <Paper
      elevation={6}
      sx={{ px: 1.25, py: 1, maxWidth: 260, pointerEvents: 'none' }}
    >
      <Typography sx={{ fontSize: 12, fontWeight: 700, textTransform: 'capitalize' }}>
        {dayLong(date)}
      </Typography>
      {occasions?.map(({ title }) => (
        <Typography
          key={title}
          sx={{ fontSize: 12 }}
        >
          ★ {title}
        </Typography>
      ))}
      <Typography sx={{ fontSize: 12, mt: 0.25 }}>
        {day ? `${num(day.campaigns)} campañas con productos` : 'Sin campañas con productos'}
      </Typography>
      {day?.top.map((name, i) => (
        <Typography
          key={name}
          sx={{ fontSize: 11, color: 'text.secondary' }}
        >
          {i + 1}. {name}
        </Typography>
      ))}
    </Paper>
  );
}

const OccasionCard = memo(function OccasionCard({
  occasion,
  onPickRange,
}: {
  occasion: PromotedOccasion;
  onPickRange: (from: string, to: string) => void;
}) {
  const { title, date, type, from, campaigns, featured, top } = occasion;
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
        <Typography sx={{ fontSize: 14, fontWeight: 800 }}>{title}</Typography>
        <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
          {dayShort(date)} · {OCCASION_LABEL[type] || type}
        </Typography>
      </Stack>
      {campaigns === 0 ? (
        <Typography sx={{ fontSize: 12, color: 'text.secondary', mt: 0.5 }}>
          Aún sin campañas en esa semana.
        </Typography>
      ) : (
        <>
          <Typography sx={{ fontSize: 12, color: 'text.secondary', mt: 0.25 }}>
            {num(campaigns)} campañas del {dayShort(from)} al {dayShort(date)}
          </Typography>
          {featured.length > 0 && (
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
                {featured.map(({ name, campaigns: times, lift }) => (
                  <Tooltip
                    key={name}
                    title={`Salió en ${num(
                      times
                    )} campañas esa semana: ${lift} veces más de lo normal`}
                  >
                    <Chip
                      size="small"
                      color="primary"
                      variant="outlined"
                      label={`${name} ×${lift}`}
                      sx={{ fontSize: 11 }}
                    />
                  </Tooltip>
                ))}
              </Stack>
            </Box>
          )}
          <Typography sx={{ fontSize: 12, mt: 0.75 }}>
            <b>Lo más promocionado:</b>{' '}
            {top.map((t) => `${t.name} (${num(t.campaigns)})`).join(', ')}
          </Typography>
          <Button
            size="small"
            sx={{ mt: 0.5, ml: -0.5 }}
            onClick={() => onPickRange(from, date)}
          >
            Ver esa semana
          </Button>
        </>
      )}
    </Box>
  );
});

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
  const [hover, setHover] = useState<Hover>(null);

  const byDate = useMemo(() => new Map(days.map((d) => [d.date, d])), [days]);
  const occasionsByDate = useMemo(() => {
    const m = new Map<string, PromotedOccasion[]>();
    for (const o of occasions) m.set(o.date, [...(m.get(o.date) || []), o]);
    return m;
  }, [occasions]);
  const specialDates = useMemo(() => new Set(occasionsByDate.keys()), [occasionsByDate]);
  const max = useMemo(() => Math.max(1, ...days.map((d) => d.campaigns)), [days]);
  const months = useMemo(() => monthsBetween(from, to), [from, to]);
  const stepOf = useCallback(
    (campaigns: number): HeatStep =>
      ramp[Math.min(ramp.length - 1, Math.ceil((campaigns / max) * ramp.length) - 1)],
    [ramp, max]
  );

  // Un solo listener para todo el calendario: la celda bajo el mouse se reconoce por data-date.
  const onMouseOver = useCallback((e: MouseEvent<HTMLElement>) => {
    const cell = (e.target as HTMLElement).closest<HTMLElement>('[data-date]');
    const date = cell?.dataset.date;
    setHover((prev) =>
      !cell || !date ? null : prev?.date === date ? prev : { date, anchor: cell }
    );
  }, []);
  const onMouseLeave = useCallback(() => setHover(null), []);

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
                {ramp.map(({ bg }) => (
                  <Box
                    key={bg}
                    sx={{ width: 14, height: 14, borderRadius: 0.5, bgcolor: bg }}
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
              onMouseOver={onMouseOver}
              onMouseLeave={onMouseLeave}
              sx={{
                display: 'grid',
                gridTemplateColumns: `repeat(auto-fill, minmax(${CELL * 7 + 12}px, 1fr))`,
                gap: 2.5,
              }}
            >
              {months.map((month) => (
                <MonthGrid
                  key={month}
                  month={month}
                  from={from}
                  to={to}
                  byDate={byDate}
                  specialDates={specialDates}
                  stepOf={stepOf}
                />
              ))}
            </Box>
            <Popper
              open={!!hover}
              anchorEl={hover?.anchor}
              placement="top"
              sx={{ zIndex: 1500, pointerEvents: 'none' }}
            >
              {hover && (
                <DayDetail
                  date={hover.date}
                  day={byDate.get(hover.date)}
                  occasions={occasionsByDate.get(hover.date)}
                />
              )}
            </Popper>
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
