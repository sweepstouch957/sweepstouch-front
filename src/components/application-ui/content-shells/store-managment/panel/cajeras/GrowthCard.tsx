'use client';

import { Box, Skeleton, Typography } from '@mui/material';
import { format } from 'date-fns';
import { useAudienceWindows } from '@/hooks/fetching/cashiers/useCashiers';
import { EmptyBlock, PanelCard } from '../../panel-kit';
import { DayBars } from './DayBars';
import { kitHintSx, kitTitleSx } from './table-kit';

interface Props {
  storeId: string;
  /** Período de la sección, días locales 'YYYY-MM-DD'. */
  startDate: string;
  endDate: string;
  /** Clientes totales de la tienda; sin dato no se menciona. */
  customerCount?: number | null;
}

const count = (value: number) => value.toLocaleString('es');

/** Crecimiento: cuántos teléfonos nuevos entraron por las cajeras cada día del período. */
export function GrowthCard({ storeId, startDate, endDate, customerCount }: Props) {
  const { data, isFetching, isError, dataUpdatedAt } = useAudienceWindows(storeId, startDate, endDate);
  const days = Array.isArray(data?.byDay) ? data.byDay.map((day) => ({ date: day.date, total: Number(day.total ?? 0) })) : [];
  const newInRange = data?.audience?.newInRange ?? 0;
  const facts = [
    `En el período entraron ${count(newInRange)} teléfonos nuevos.`,
    typeof customerCount === 'number' && `La tienda tiene ${count(customerCount)} clientes en total.`,
    dataUpdatedAt > 0 && `Actualizado a las ${format(dataUpdatedAt, 'HH:mm')}.`,
  ].filter(Boolean);

  return (
    <PanelCard
      aria-labelledby="cajeras-crecimiento-titulo"
      sx={{ p: 2.5 }}
    >
      <Typography
        id="cajeras-crecimiento-titulo"
        component="h2"
        sx={kitTitleSx}
      >
        Números nuevos por día
      </Typography>
      <Typography sx={kitHintSx}>Teléfonos que no estaban en la base y entraron por una cajera.</Typography>

      <Box sx={{ mt: 2 }}>
        {isFetching ? (
          <Skeleton
            variant="rounded"
            height={180}
          />
        ) : isError ? (
          <Typography
            role="alert"
            sx={{ fontSize: 13, color: 'error.main' }}
          >
            No se pudieron cargar los datos de este período.
          </Typography>
        ) : !days.some((day) => day.total > 0) ? (
          <EmptyBlock
            title="Sin números nuevos en este período"
            hint="Cuando una cajera registre un teléfono que no estaba en la base, aparece acá."
          />
        ) : (
          <DayBars
            days={days}
            unit="Números nuevos"
          />
        )}
      </Box>

      {!isFetching && !isError && <Typography sx={{ ...kitHintSx, mt: 1.5 }}>{facts.join(' ')}</Typography>}
      <Typography sx={{ ...kitHintSx, mt: 0.25 }}>No hay datos anteriores al 3 de noviembre de 2025.</Typography>
    </PanelCard>
  );
}
