'use client';

import { Box, Button, Collapse, InputBase, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { kitButton, Segmented } from '../../content-shells/store-managment/panel-kit';
import { ANY, STATUS_TABS } from './campaign-constants';
import CampaignAdvancedFilters, {
  ADVANCED_CLEARED,
  advancedFiltersOn,
} from './CampaignAdvancedFilters';
import CampaignStorePicker from './CampaignStorePicker';
import type { CampaignListFilters } from './use-campaigns-list';

type Props = {
  filters: CampaignListFilters;
  setFilters: (next: CampaignListFilters) => void;
  /** Listado de una sola tienda: no se ofrece elegir tienda. */
  storeId?: string;
  /** Cuántas campañas quedan con los filtros puestos. */
  total?: number;
  /**
   * Dentro de "Más filtros" del panel de una tienda: el estado ya son las pestañas y el
   * buscador va aparte, así que acá sólo van (y sólo se limpian) los demás.
   */
  embedded?: boolean;
};

type BarProps = Omit<Props, 'embedded'>;

const SEARCH_DELAY = 350;

const quietButtonSx = {
  minHeight: 40,
  px: 1.25,
  borderRadius: '12px',
  fontSize: 13,
  fontWeight: 600,
  textTransform: 'none',
  whiteSpace: 'nowrap',
  color: 'text.secondary',
  '&:hover': { color: 'primary.main', bgcolor: 'transparent' },
} as const;

const countLabel = (total: number) =>
  `${total.toLocaleString('en-US')} ${total === 1 ? 'campaña' : 'campañas'}`;

/** Sólo el bloque de filtros de uso ocasional, para plegar dentro de otra barra. */
function EmbeddedFilters({ filters, setFilters }: BarProps) {
  const patch = (next: Partial<CampaignListFilters>) => setFilters({ ...filters, ...next, page: 1 });
  return (
    <Box sx={{ px: 2, py: 1.5, borderTop: '1px solid', borderColor: 'divider' }}>
      <CampaignAdvancedFilters
        filters={filters}
        onChange={patch}
        onClear={advancedFiltersOn(filters) > 0 ? () => patch(ADVANCED_CLEARED) : undefined}
      />
    </Box>
  );
}

/**
 * Barra del listado general: pestañas por estado, buscador por título y tienda a la vista;
 * fechas, tipo, proveedor, entrega y Circularss quedan en "Más filtros".
 */
function ListFilterBar({ filters, setFilters, storeId, total }: BarProps) {
  const [query, setQuery] = useState(filters.title || '');
  const advancedOn = advancedFiltersOn(filters);
  const [moreOpen, setMoreOpen] = useState(advancedOn > 0);
  const patch = (next: Partial<CampaignListFilters>) => setFilters({ ...filters, ...next, page: 1 });

  // El buscador filtra al dejar de escribir, no en cada tecla.
  useEffect(() => {
    const title = query.trim();
    if (title === (filters.title || '')) return undefined;
    const timer = setTimeout(() => setFilters({ ...filters, title, page: 1 }), SEARCH_DELAY);
    return () => clearTimeout(timer);
  }, [query, filters, setFilters]);

  const anyFilterOn =
    advancedOn > 0 ||
    !!filters.status ||
    !!filters.title ||
    !!filters.storeName ||
    !!(filters.storeId && !storeId);

  const clearAll = () => {
    setQuery('');
    setFilters({ ...ADVANCED_CLEARED, status: '', storeId: storeId || '', page: 1, limit: filters.limit });
  };

  return (
    <Box sx={{ borderBottom: '1px solid', borderColor: 'divider' }}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.25, px: 2, py: 1.5 }}>
        {/* En el teléfono las pestañas van en un renglón que se desliza con el dedo. */}
        <Box
          sx={{
            flex: { xs: '1 1 100%', sm: '0 1 auto' },
            minWidth: 0,
            overflowX: { xs: 'auto', sm: 'visible' },
            scrollbarWidth: 'none',
            '&::-webkit-scrollbar': { display: 'none' },
            '& > [role="group"]': {
              flexWrap: { xs: 'nowrap', sm: 'wrap' },
              maxWidth: { xs: 'none', sm: '100%' },
            },
          }}
        >
          <Segmented
            ariaLabel="Campañas por estado"
            value={filters.status || ANY}
            onChange={(next) => patch({ status: next === ANY ? '' : next })}
            options={STATUS_TABS}
          />
        </Box>
        <InputBase
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar por título…"
          inputProps={{ 'aria-label': 'Buscar campaña por título' }}
          sx={{
            flex: { xs: '1 1 100%', sm: '1 1 200px' },
            minWidth: 0,
            height: { xs: 44, sm: 40 },
            px: 1.75,
            borderRadius: '12px',
            border: '1px solid',
            borderColor: 'divider',
            // 16px en el teléfono: con menos, el iPhone hace zoom al tocar el campo.
            fontSize: { xs: 16, sm: 13.5 },
            '&.Mui-focused': { borderColor: 'primary.main' },
          }}
        />
        {!storeId && (
          <CampaignStorePicker
            value={filters.storeId}
            onChange={(id) => patch({ storeId: id })}
          />
        )}
        <Button
          aria-expanded={moreOpen}
          onClick={() => setMoreOpen((open) => !open)}
          sx={kitButton.outline}
        >
          {advancedOn > 0 ? `Más filtros · ${advancedOn}` : 'Más filtros'}
        </Button>
        {anyFilterOn && (
          <Button
            onClick={clearAll}
            sx={quietButtonSx}
          >
            Quitar filtros
          </Button>
        )}
        {total !== undefined && (
          <Typography
            aria-live="polite"
            sx={{ ml: 'auto', fontSize: 12.5, color: 'text.secondary', whiteSpace: 'nowrap' }}
          >
            {countLabel(total)}
          </Typography>
        )}
      </Box>
      <Collapse
        in={moreOpen}
        unmountOnExit
      >
        {/* El medio punto de arriba deja sitio a las etiquetas, que montan sobre el borde. */}
        <Box sx={{ px: 2, pt: 0.5, pb: 1.5 }}>
          <CampaignAdvancedFilters
            filters={filters}
            onChange={patch}
          />
        </Box>
      </Collapse>
    </Box>
  );
}

export default function CampaignsFilters({ embedded = false, ...bar }: Props) {
  return embedded ? <EmbeddedFilters {...bar} /> : <ListFilterBar {...bar} />;
}
