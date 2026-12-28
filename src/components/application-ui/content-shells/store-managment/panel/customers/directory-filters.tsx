'use client';

import { ButtonBase } from '@mui/material';
import { PANEL, StatRow, StatTile } from '../../panel-kit';
import type { CampaignFilter } from './use-store-customers';

type Stats = { total: number; active: number; inactive: number };

type Props = {
  /** Sin dato (la consulta falló o no llegó) se pinta "—", nunca un cero que parece real. */
  stats?: Stats;
  value: CampaignFilter;
  onChange: (next: CampaignFilter) => void;
};

const count = (n?: number) => (n ?? 0).toLocaleString('es-US');

function buildFilters(stats?: Stats): { id: CampaignFilter; label: string; value: string; hint: string }[] {
  const share = stats && stats.total > 0 ? Math.round((stats.active / stats.total) * 100) : null;
  return [
    {
      id: 'all',
      label: 'Todos',
      value: stats ? count(stats.total) : '—',
      hint: 'Toca una tarjeta para filtrar',
    },
    {
      id: 'on',
      label: 'Reciben campañas',
      value: stats ? count(stats.active) : '—',
      hint: share === null ? 'Con las campañas encendidas' : `${share}% de la base`,
    },
    {
      id: 'off',
      label: 'No reciben',
      value: stats ? count(stats.inactive) : '—',
      hint: 'Apagados o dados de baja',
    },
  ];
}

/** Los tres números de la base. Cada uno es un botón que filtra la tabla de abajo. */
export default function DirectoryFilters({ stats, value, onChange }: Props) {
  return (
    <StatRow min={200}>
      {buildFilters(stats).map((f) => {
        const on = f.id === value;
        return (
          <ButtonBase
            key={f.id}
            component="div"
            aria-pressed={on}
            aria-label={`${f.label}: ${f.value}`}
            onClick={() => onChange(f.id)}
            sx={{
              display: 'block',
              textAlign: 'left',
              borderRadius: `${PANEL.radiusKpi}px`,
              // El elegido se marca con un aro rosa, además de `aria-pressed`.
              boxShadow: on ? (t) => `0 0 0 2px ${t.palette.primary.main}` : 'none',
              transition: 'box-shadow .15s',
              '&:hover': on ? undefined : { boxShadow: (t) => `0 0 0 1px ${t.palette.text.disabled}` },
              '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 },
              '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
            }}
          >
            <StatTile
              label={f.label}
              value={f.value}
              hint={f.hint}
            />
          </ButtonBase>
        );
      })}
    </StatRow>
  );
}
