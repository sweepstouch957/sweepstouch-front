'use client';

import { Box, Typography } from '@mui/material';
import { invalidRateColor } from '@/components/application-ui/tables/cashiers/cashier-helpers';
import { StatRow, StatTile } from '../../panel-kit';
import { kitHintSx } from './table-kit';
import { pendingPrizes, usePrizes } from './use-prizes';
import { TEAM_PAGE_SIZE, useTeam, type PeriodTotals } from './use-team';

interface Props {
  storeId: string;
  startDate: string;
  endDate: string;
}

const count = (value: number) => value.toLocaleString('es');

/** «María y Carmen» o «María, Carmen y 2 más»: a quién se le debe un premio. */
export function namesLine(names: string[]): string {
  if (names.length <= 2) return names.join(' y ');
  return `${names.slice(0, 2).join(', ')} y ${names.length - 2} más`;
}

function validTile(totals: PeriodTotals) {
  if (totals.validPercent === null) return { value: '—', hint: 'Todavía no se revisó ningún número', tone: 'neutral' as const };
  const rate = invalidRateColor(100 - totals.validPercent);
  return {
    value: `${totals.validPercent}%`,
    hint: `${count(totals.invalid)} inválidos de ${count(totals.checked)} revisados`,
    tone: rate === 'success' ? ('neutral' as const) : rate,
  };
}

/** Los cuatro números del período, en una sola fila. Son de toda la tienda. */
export function CajerasKpis({ storeId, startDate, endDate }: Props) {
  const team = useTeam(storeId, startDate, endDate);
  const prizes = usePrizes(
    storeId,
    team.members.map((member) => member.cashierId)
  );
  const owed = pendingPrizes(team.members, prizes);
  const totals = team.isLoading ? null : team.totals;
  const valid = totals ? validTile(totals) : null;
  const prizesReady = Boolean(totals) && !owed.loading;

  return (
    <Box
      component="section"
      aria-label="Números del período"
    >
      <StatRow>
        <StatTile
          label="Registros"
          value={totals ? count(totals.registrations) : '—'}
          hint="Hechos por las cajeras"
        />
        <StatTile
          label="Números nuevos"
          value={totals ? count(totals.newNumbers) : '—'}
          hint="No estaban en la base"
        />
        <StatTile
          label="Números válidos"
          value={valid?.value ?? '—'}
          hint={valid?.hint ?? ' '}
          tone={valid?.tone}
        />
        <StatTile
          label="Premios por pagar"
          value={prizesReady ? count(owed.count) : '—'}
          hint={!prizesReady ? ' ' : owed.count ? namesLine(owed.names) : 'Nadie por ahora'}
          tone={prizesReady && owed.count ? 'warning' : 'neutral'}
        />
      </StatRow>
      {team.isError && (
        <Typography
          role="alert"
          sx={{ ...kitHintSx, mt: 0.75, color: 'error.main' }}
        >
          No se pudieron cargar los números de este período. Cambia el período o vuelve a intentarlo.
        </Typography>
      )}
      {!team.complete && !team.isLoading && (
        <Typography sx={{ ...kitHintSx, mt: 0.75 }}>
          Los premios por pagar cuentan a las primeras {TEAM_PAGE_SIZE} cajeras del ranking.
        </Typography>
      )}
    </Box>
  );
}
