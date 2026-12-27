'use client';

import {
  kitButton,
  PanelCard,
  panelDivider,
  StatusPill,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import {
  Fold,
  useShowMore,
} from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import { num } from '@/components/application-ui/content-shells/store-managment/panel/sweepstakes/constants';
import {
  datesText,
  plural,
  statusInfo,
} from '@/components/application-ui/content-shells/sweepstake-stats/constants';
import {
  DataList,
  MoreButton,
  type Column,
} from '@/components/application-ui/content-shells/sweepstake-stats/data-list';
import { Box, Button, Typography, type Theme } from '@mui/material';
import Link from 'next/link';
import { routes } from 'src/router/routes';
import type { SweepstakeRow } from './constants';

type TopStore = SweepstakeRow['topStores'][number];

const STORE_COLUMNS: Column<TopStore>[] = [
  { label: 'Tienda', render: (s) => s.storeName },
  { label: 'Participantes', numeric: true, render: (s) => num(s.participants) },
  { label: 'Clientes nuevos', numeric: true, render: (s) => num(s.newUsers) },
];

function Figure({ label, value }: { label: string; value: number }) {
  return (
    <Box sx={{ minWidth: 96 }}>
      <Typography sx={{ fontSize: 14, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
        {num(value)}
      </Typography>
      <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{label}</Typography>
    </Box>
  );
}

function SweepstakeItem({ sweepstake }: { sweepstake: SweepstakeRow }) {
  const status = statusInfo(sweepstake.status);
  const { topStores, storesLackingOptin } = sweepstake;

  return (
    <Box
      component="li"
      sx={{
        borderBottom: (t: Theme) => `1px solid ${panelDivider(t)}`,
        '&:last-of-type': { borderBottom: 0 },
      }}
    >
      <Box
        sx={{ px: 2.25, pt: 1.75, pb: 1, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5 }}
      >
        <Box sx={{ flex: '1 1 260px', minWidth: 0 }}>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
            <Typography
              component="h2"
              sx={{ m: 0, fontSize: 14.5, fontWeight: 700, overflowWrap: 'anywhere' }}
            >
              {sweepstake.name}
            </Typography>
            <StatusPill
              label={status.label}
              tone={status.tone}
            />
          </Box>
          <Typography sx={{ mt: 0.25, fontSize: 12.5, color: 'text.secondary' }}>
            {datesText(sweepstake.startDate, sweepstake.endDate)}
          </Typography>
          {storesLackingOptin > 0 && (
            <Typography sx={{ mt: 0.25, fontSize: 12.5, fontWeight: 600, color: 'warning.dark' }}>
              Falta el enlace de registro en {plural(storesLackingOptin, 'tienda', 'tiendas')}
            </Typography>
          )}
        </Box>
        <Figure
          label="Participantes"
          value={sweepstake.totalParticipants}
        />
        <Figure
          label="Clientes nuevos"
          value={sweepstake.totalNewUsers}
        />
        <Button
          component={Link}
          href={routes.admin.management.sweepstakes.stats(sweepstake.id)}
          aria-label={`Ver resultados de ${sweepstake.name}`}
          sx={kitButton.outline}
        >
          Ver resultados
        </Button>
      </Box>
      {topStores.length > 0 ? (
        <Fold title="Tiendas con más participantes">
          <DataList
            rows={topStores}
            rowKey={(s) => String(s.storeId)}
            columns={STORE_COLUMNS}
            empty={{ title: 'Sin tiendas', hint: '' }}
          />
        </Fold>
      ) : (
        <Typography sx={{ px: 2.25, pb: 1.75, fontSize: 12.5, color: 'text.secondary' }}>
          Nadie se ha registrado con estos filtros.
        </Typography>
      )}
    </Box>
  );
}

/** Un renglón por sorteo, del que más participantes tiene al que menos. */
export function SweepstakesTab({ sweepstakes, loading }: { sweepstakes: SweepstakeRow[]; loading: boolean }) {
  const { visible, hidden, showMore } = useShowMore(sweepstakes);

  return (
    <PanelCard aria-label="Sorteos">
      {loading || sweepstakes.length === 0 ? (
        <DataList
          rows={[]}
          rowKey={() => ''}
          columns={[]}
          loading={loading}
          empty={{
            title: 'Ningún sorteo con estos filtros',
            hint: 'Toca «Quitar filtros» o elige otras fechas.',
          }}
        />
      ) : (
        <Box
          component="ul"
          sx={{ listStyle: 'none', m: 0, p: 0 }}
        >
          {visible.map((sweepstake) => (
            <SweepstakeItem
              key={sweepstake.id}
              sweepstake={sweepstake}
            />
          ))}
        </Box>
      )}
      <MoreButton
        hidden={hidden}
        onClick={showMore}
      />
    </PanelCard>
  );
}
