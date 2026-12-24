'use client';

import {
  FilterPill,
  StatusPill,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { Stack } from '@mui/material';
import { memo } from 'react';
import { type Diff, type DiffKind } from '../domain/circulars';

const KINDS: { kind: DiffKind; label: (n: number) => string }[] = [
  { kind: 'changed', label: (n) => `${n} cambian de precio` },
  { kind: 'added', label: (n) => `${n} nuevos` },
  { kind: 'removed', label: (n) => `${n} salen` },
];

/** Resumen del comparativo; cada píldora abre (o cierra) su tabla. */
function DiffChips({
  diff,
  loading,
  open,
  onToggle,
}: {
  diff: Diff;
  loading: boolean;
  open: DiffKind | null;
  onToggle: (kind: DiffKind) => void;
}) {
  return (
    <Stack
      direction="row"
      alignItems="center"
      gap={1}
      flexWrap="wrap"
    >
      <StatusPill label={loading ? 'Comparando…' : `${diff.same} siguen igual`} />
      {KINDS.map(({ kind, label }) => (
        <FilterPill
          key={kind}
          label={label(diff[kind].length)}
          active={open === kind}
          // Sin productos en el grupo no hay tabla que abrir.
          onClick={diff[kind].length ? () => onToggle(kind) : undefined}
        />
      ))}
    </Stack>
  );
}

export default memo(DiffChips);
