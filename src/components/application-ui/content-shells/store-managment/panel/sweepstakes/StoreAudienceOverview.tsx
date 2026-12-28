'use client';

import {
  sweepstakesClient,
  type AudienceStoreRow,
  type AudienceWeeklySnapshot,
} from '@/services/sweepstakes.service';
import { Box, Button, Collapse, Skeleton, Stack, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { useState } from 'react';
import { EmptyBlock, kitButton, PanelCard, StatRow, StatTile } from '../../panel-kit';
import BarStrip from './BarStrip';
import { num } from './constants';

const FIVE_MINUTES = 5 * 60_000;
const WEEKS = 12;

const weekDay = (value: string) => format(new Date(value), 'd MMM', { locale: es });
const signed = (pct: number) => `${pct >= 0 ? '+' : '−'}${Math.abs(pct).toFixed(0)}%`;

/** "12% más que un día normal" / "8% menos que un día normal". */
function versusNormal(yesterday: AudienceStoreRow['yesterday']) {
  const pct = Math.abs(yesterday.deltaVsAverage).toFixed(0);
  return `${pct}% ${yesterday.aboveAverage ? 'más' : 'menos'} que un día normal`;
}

function Numbers({ store }: { store: AudienceStoreRow }) {
  return (
    <StatRow min={180}>
      <StatTile
        label="Un día normal"
        value={num(store.dailyAverage)}
        hint="Promedio de 30 días, sin los días de evento"
      />
      <StatTile
        label="Ayer"
        value={num(store.yesterday?.total)}
        hint={store.yesterday ? versusNormal(store.yesterday) : undefined}
        tone={store.yesterday ? (store.yesterday.aboveAverage ? 'success' : 'warning') : 'neutral'}
      />
      <StatTile
        label="Últimos 30 días"
        value={num(store.totalContacts30d)}
        hint={`${num(store.daysWithData)} días con registros`}
      />
      <StatTile
        label="Clientes en la base"
        value={num(store.customerCount)}
        hint="Todos los que tiene la tienda"
      />
    </StatRow>
  );
}

function WeeklyBars({ weeks, growth }: { weeks: AudienceWeeklySnapshot[]; growth?: number }) {
  const first = weeks[0];
  const last = weeks[weeks.length - 1];
  return (
    <Box>
      <Typography sx={{ fontSize: 13.5, fontWeight: 700 }}>Registros por semana</Typography>
      <Typography sx={{ fontSize: 12.5, color: 'text.secondary', mb: 1.5 }}>
        Las últimas {weeks.length} semanas.
        {typeof growth === 'number' && ` De la primera a la última: ${signed(growth)}.`}
      </Typography>
      <BarStrip
        height={110}
        ariaLabel={`Registros por semana, de la semana del ${weekDay(first.weekStart)} a la del ${weekDay(last.weekStart)}.`}
        bars={weeks.map((week) => ({
          key: `${week.year}-${week.week}`,
          value: week.total,
          tip: `Semana del ${weekDay(week.weekStart)}: ${num(week.total)} registros (${num(week.newUsers)} nuevos)`,
        }))}
        startLabel={`Semana del ${weekDay(first.weekStart)}`}
        endLabel={`Semana del ${weekDay(last.weekStart)}`}
      />
    </Box>
  );
}

function Details({ storeId }: { storeId: string }) {
  const audience = useQuery({
    queryKey: ['audience', 'by-store', storeId],
    queryFn: () => sweepstakesClient.getAudienceByStore({ storeId }),
    enabled: !!storeId,
    staleTime: FIVE_MINUTES,
  });
  const history = useQuery({
    queryKey: ['audience', 'history', storeId],
    queryFn: () => sweepstakesClient.getAudienceHistory({ storeId, weeks: WEEKS }),
    enabled: !!storeId,
    staleTime: FIVE_MINUTES,
  });

  const store = audience.data?.data?.[0];
  const weeks = history.data?.data ?? [];

  if (audience.isLoading || history.isLoading) {
    return (
      <Skeleton
        variant="rounded"
        height={120}
      />
    );
  }

  if (!store && weeks.length === 0) {
    return (
      <EmptyBlock
        title={audience.isError ? 'No se pudo cargar' : 'Todavía no hay datos'}
        hint={
          audience.isError
            ? 'Cierra este bloque y vuelve a abrirlo para reintentar.'
            : 'Aparecen cuando la tienda junta unos días de registros.'
        }
      />
    );
  }

  return (
    <Stack gap={2}>
      {store && <Numbers store={store} />}
      {weeks.length > 0 && (
        <WeeklyBars
          weeks={weeks}
          growth={history.data?.trend?.growthPercent}
        />
      )}
      <Typography sx={{ fontSize: 12.5, color: 'text.secondary', lineHeight: 1.5 }}>
        Un día de evento es aquel en que más de la mitad de los registros los hicieron promotoras:
        no se cuenta para el promedio, porque no es un día normal.
        {store && store.activationDaysExcluded > 0
          ? ` En estos 30 días hubo ${num(store.activationDaysExcluded)}.`
          : ''}{' '}
        Estos números se actualizan solos cada lunes.
      </Typography>
    </Stack>
  );
}

interface Props {
  storeId: string;
}

/**
 * Ritmo normal de la tienda: el promedio de un día cualquiera y las últimas
 * semanas. Va plegado al final de Sorteos: el diseño no lo muestra, pero sirve
 * para saber si un día fue bueno. Los datos se piden recién al abrirlo.
 */
export default function StoreAudienceOverview({ storeId }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <PanelCard>
      <Stack
        direction="row"
        flexWrap="wrap"
        alignItems="center"
        gap={1.5}
        sx={{ px: 2.25, py: 1.75 }}
      >
        <Box sx={{ flex: '1 1 280px', minWidth: 0 }}>
          <Typography
            component="h2"
            sx={{ fontSize: 14.5, fontWeight: 700 }}
          >
            Ritmo normal de la tienda
          </Typography>
          <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>
            Cuánta gente se registra en un día cualquiera y cómo vienen las últimas semanas.
          </Typography>
        </Box>
        <Button
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
          sx={kitButton.outline}
        >
          {open ? 'Ocultar' : 'Ver'}
        </Button>
      </Stack>
      <Collapse
        in={open}
        unmountOnExit
      >
        <Box sx={{ px: 2.25, py: 2, borderTop: '1px solid', borderColor: 'divider' }}>
          <Details storeId={storeId} />
        </Box>
      </Collapse>
    </PanelCard>
  );
}
