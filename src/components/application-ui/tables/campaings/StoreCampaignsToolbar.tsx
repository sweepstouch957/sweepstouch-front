'use client';

import { Box, Button, Collapse, InputBase } from '@mui/material';
import { useEffect, useState } from 'react';
import { kitButton, Segmented } from '../../content-shells/store-managment/panel-kit';
import CampaignsFilters from './CampaignsFilters';

type Filters = Record<string, any>;

interface Props {
  filters: Filters;
  setFilters: (next: Filters) => void;
  storeId: string;
  /** Campañas por estado con los demás filtros puestos (`all` = todas). Sin dato, sin número. */
  counts?: Record<string, number>;
}

const ALL = 'all';

/** Las pestañas del diseño. Las dos últimas sólo aparecen si la tienda tiene campañas así. */
const TABS: { value: string; label: string; optional?: boolean }[] = [
  { value: 'scheduled', label: 'Programadas' },
  { value: 'completed', label: 'Enviadas' },
  { value: 'draft', label: 'Borradores' },
  { value: 'active', label: 'En curso', optional: true },
  { value: 'cancelled', label: 'Canceladas', optional: true },
];

/** Pestañas visibles con su número: "Programadas 2 · Enviadas 14 · Borradores 0 · Todas". */
export function statusTabs(counts: Record<string, number> | undefined, current: string) {
  const tabs = TABS.filter(
    (t) => !t.optional || (counts?.[t.value] ?? 0) > 0 || t.value === current
  ).map((t) => ({
    value: t.value,
    label: counts ? `${t.label} ${(counts[t.value] ?? 0).toLocaleString('en-US')}` : t.label,
  }));
  return [...tabs, { value: ALL, label: 'Todas' }];
}

/** Filtros que el diseño no muestra: van plegados y se cuentan en el botón. */
const HIDDEN_FILTERS = ['type', 'platform', 'deliveryRate', 'circularss', 'startDate'] as const;

const SEARCH_DELAY = 350;

/**
 * Barra del listado dentro de una tienda: pestañas por estado y buscador, como en el diseño.
 * Rango de fechas, tipo, proveedor, entrega y Circularss quedan en "Más filtros".
 */
export default function StoreCampaignsToolbar({ filters, setFilters, storeId, counts }: Props) {
  const status = filters.status || ALL;
  const [query, setQuery] = useState<string>(filters.title || '');
  const hiddenOn = HIDDEN_FILTERS.filter((k) => !!filters[k]).length;
  const [moreOpen, setMoreOpen] = useState(hiddenOn > 0);

  // El buscador filtra al dejar de escribir, no en cada tecla.
  useEffect(() => {
    const title = query.trim();
    if (title === (filters.title || '')) return undefined;
    const timer = setTimeout(() => setFilters({ ...filters, title, page: 1 }), SEARCH_DELAY);
    return () => clearTimeout(timer);
  }, [query, filters, setFilters]);

  return (
    <Box sx={{ borderBottom: '1px solid', borderColor: 'divider' }}>
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 1.25,
          px: 2,
          py: 1.5,
        }}
      >
        <Segmented
          ariaLabel="Campañas por estado"
          value={status}
          onChange={(next) => setFilters({ ...filters, status: next === ALL ? '' : next, page: 1 })}
          options={statusTabs(counts, status)}
        />
        <InputBase
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar por título…"
          inputProps={{ 'aria-label': 'Buscar campaña' }}
          sx={{
            flex: '1 1 200px',
            minWidth: 0,
            height: 40,
            px: 1.75,
            borderRadius: '12px',
            border: '1px solid',
            borderColor: 'divider',
            fontSize: 13.5,
            '&.Mui-focused': { borderColor: 'primary.main' },
          }}
        />
        <Button
          aria-expanded={moreOpen}
          onClick={() => setMoreOpen((o) => !o)}
          sx={kitButton.outline}
        >
          {hiddenOn > 0 ? `Más filtros · ${hiddenOn}` : 'Más filtros'}
        </Button>
      </Box>
      <Collapse
        in={moreOpen}
        unmountOnExit
      >
        <CampaignsFilters
          filters={filters}
          setFilters={setFilters}
          storeId={storeId}
          embedded
        />
      </Collapse>
    </Box>
  );
}
