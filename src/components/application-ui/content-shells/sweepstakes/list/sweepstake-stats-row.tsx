'use client';

import { StatRow, StatTile } from '../../store-managment/panel-kit';
import { useSweepstakeCounts } from './use-sweepstakes-list';

const num = (n?: number) => (n === undefined ? '…' : n.toLocaleString('en-US'));

export default function SweepstakeStatsRow() {
  const { active, ending, completed } = useSweepstakeCounts();
  return (
    <StatRow min={140}>
      <StatTile
        label="En curso"
        value={num(active)}
        hint="La gente puede participar"
      />
      <StatTile
        label="Terminan pronto"
        value={num(ending)}
        hint="En los próximos 7 días"
        tone={ending ? 'warning' : 'neutral'}
      />
      <StatTile
        label="Terminados"
        value={num(completed)}
        hint="Ya pasó su fecha"
      />
    </StatRow>
  );
}
