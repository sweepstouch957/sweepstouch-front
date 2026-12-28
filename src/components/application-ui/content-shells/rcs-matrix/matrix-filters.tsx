'use client';

import {
  FilterPill,
  PanelCard,
  Segmented,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { Box, Button, MenuItem, TextField, Tooltip } from '@mui/material';
import { PRESETS, presetKeyOf, splitStoreTitle } from './constants';
import type { Range } from './matrix-model';
import { ControlLabel, quietButtonSx, SearchField } from './ui';
import type { MatrixFilters as Filters, WaFilter } from './use-matrix-data';
import { ANSWERED, WA_META, type WaState } from './whatsapp-bot';

/** Primero los que contestaron (a ellos se les llama) y al final los que no. */
const WA_OPTIONS: readonly WaState[] = [...ANSWERED, 'sent'];

const PERIOD_OPTIONS = PRESETS.map((p) => ({ value: p.key, label: p.label }));

interface Props {
  filters: Filters;
  /** Tiendas con gente en el período, para elegir una desde el teléfono. */
  stores: { slug: string; name: string; people: number }[];
  /** Cuántas personas hay en cada respuesta al WhatsApp. */
  waCounts: Record<string, number>;
  onChange: (patch: Partial<Filters>) => void;
}

/** Período, búsqueda, tienda (en el teléfono) y respuesta al WhatsApp, en una sola tarjeta. */
export function MatrixFilters({ filters, stores, waCounts, onChange }: Props) {
  const setRange = (key: string) => {
    const range: Range | undefined = PRESETS.find((p) => p.key === key)?.range();
    if (range) onChange({ range });
  };

  return (
    <PanelCard
      aria-label="Filtros"
      sx={{ px: 2, py: 1.5, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.25 }}
    >
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
        <ControlLabel>Período</ControlLabel>
        <Segmented
          ariaLabel="Período"
          value={presetKeyOf(filters.range)}
          onChange={setRange}
          options={PERIOD_OPTIONS}
        />
      </Box>

      <SearchField
        value={filters.q}
        onChange={(q) => onChange({ q })}
        placeholder="Buscar por nombre, teléfono o número de pedido"
        ariaLabel="Buscar persona"
        sx={{ flex: '1 1 240px' }}
      />

      {/* En pantallas anchas la tienda se elige en la columna de la izquierda. */}
      <TextField
        select
        size="small"
        label="Tienda"
        value={filters.store}
        onChange={(e) => onChange({ store: e.target.value })}
        sx={{
          display: { md: 'none' },
          flex: '1 1 100%',
          '& .MuiOutlinedInput-root': { borderRadius: '12px', fontSize: 13.5 },
        }}
        SelectProps={{ MenuProps: { PaperProps: { sx: { maxHeight: 360 } } } }}
      >
        <MenuItem value="all">Todas las tiendas</MenuItem>
        {stores.map((s) => (
          <MenuItem
            key={s.slug}
            value={s.slug}
          >
            {splitStoreTitle(s.name).title} ({s.people})
          </MenuItem>
        ))}
      </TextField>

      <Box
        role="group"
        aria-label="Filtrar por respuesta al WhatsApp"
        sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 0.75 }}
      >
        <ControlLabel>Respuesta al WhatsApp</ControlLabel>
        {WA_OPTIONS.map((option) => {
          const count = waCounts[option] || 0;
          const active = filters.waFilter === option;
          const enabled = count > 0 || active;
          const next: WaFilter = active ? 'all' : option;
          return (
            <Tooltip
              key={option}
              title={WA_META[option].hint}
            >
              <Box
                component="span"
                sx={{ display: 'inline-flex', opacity: enabled ? 1 : 0.5 }}
              >
                <FilterPill
                  label={`${WA_META[option].label} · ${count}`}
                  active={active}
                  onClick={enabled ? () => onChange({ waFilter: next }) : undefined}
                />
              </Box>
            </Tooltip>
          );
        })}
        {filters.waFilter !== 'all' && (
          <Button
            onClick={() => onChange({ waFilter: 'all' })}
            sx={quietButtonSx}
          >
            Quitar filtro
          </Button>
        )}
      </Box>
    </PanelCard>
  );
}
