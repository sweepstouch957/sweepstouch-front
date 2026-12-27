'use client';

import { Box, Button, Skeleton, Stack, Typography, useMediaQuery, type Theme } from '@mui/material';
import { EmptyBlock, kitButton, PanelCard, panelDivider } from '../../store-managment/panel-kit';
import ListFilters from './list-filters';
import { emptyMessage } from './list-model';
import { SweepstakeCards, SweepstakesTable } from './list-rows';
import SweepstakeStatsRow from './sweepstake-stats-row';
import { useSweepstakesList } from './use-sweepstakes-list';

/** Los sorteos: números, filtros y la lista. Es el único archivo que conoce las consultas. */
export default function SweepstakesList() {
  const list = useSweepstakesList();
  const phone = useMediaQuery((t: Theme) => t.breakpoints.down('md'));
  const { rows, filters } = list;

  const body = () => {
    if (list.loading)
      return (
        <Stack
          gap={1}
          aria-busy
          sx={{ p: 2 }}
        >
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton
              key={i}
              variant="rounded"
              height={52}
            />
          ))}
        </Stack>
      );
    if (list.failed)
      return (
        <WithAction
          title="No se pudieron cargar los sorteos"
          hint="Puede ser la conexión. Espera un momento y vuelve a intentarlo."
          action="Volver a intentar"
          onAction={list.retry}
        />
      );
    if (!rows.length)
      return (
        <WithAction
          {...emptyMessage(filters)}
          // Lo más común: buscar por nombre uno que ya terminó estando en «En curso».
          action={filters.status ? 'Buscar en todos los sorteos' : undefined}
          onAction={() => list.change({ status: '' })}
        />
      );
    return phone ? <SweepstakeCards rows={rows} /> : <SweepstakesTable rows={rows} />;
  };

  return (
    <Stack gap={2}>
      <SweepstakeStatsRow />
      <PanelCard aria-label="Lista de sorteos">
        <ListFilters
          filters={filters}
          total={list.total}
          loading={list.loading}
          updating={list.updating}
          onChange={list.change}
        />
        {body()}
        {list.pages > 1 && (
          <Box
            component="nav"
            aria-label="Páginas de sorteos"
            sx={{
              px: 2,
              py: 1.25,
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              borderTop: (t: Theme) => `1px solid ${panelDivider(t)}`,
            }}
          >
            <Typography sx={{ flex: 1, fontSize: 12.5, color: 'text.secondary' }}>
              Página {list.page} de {list.pages}
            </Typography>
            <Button
              disabled={list.page <= 1}
              onClick={() => list.setPage(list.page - 1)}
              sx={kitButton.outline}
            >
              Anterior
            </Button>
            <Button
              disabled={list.page >= list.pages}
              onClick={() => list.setPage(list.page + 1)}
              sx={kitButton.outline}
            >
              Siguiente
            </Button>
          </Box>
        )}
      </PanelCard>
    </Stack>
  );
}

function WithAction({
  title,
  hint,
  action,
  onAction,
}: {
  title: string;
  hint: string;
  action?: string;
  onAction: () => void;
}) {
  return (
    <Stack
      alignItems="center"
      sx={{ pb: 3 }}
    >
      <EmptyBlock
        title={title}
        hint={hint}
      />
      {action && (
        <Button
          onClick={onAction}
          sx={kitButton.outline}
        >
          {action}
        </Button>
      )}
    </Stack>
  );
}
