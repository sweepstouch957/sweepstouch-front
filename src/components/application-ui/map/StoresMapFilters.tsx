'use client';

import {
  FilterPill,
  PanelCard,
  Segmented,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { Box, Button, InputBase, Stack, Typography, type SxProps, type Theme } from '@mui/material';
import { useState, type ReactNode } from 'react';
import type { StatusFilter, StoreMapFilters } from './stores-map.domain';

type Props = {
  value: StoreMapFilters;
  /** Cuántos filtros están puestos, contando la búsqueda. */
  activeCount: number;
  onChange: (patch: Partial<StoreMapFilters>) => void;
  onClear: () => void;
};

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'Todas' },
  { value: 'active', label: 'Activas' },
  { value: 'inactive', label: 'Inactivas' },
];

const inputSx = {
  height: 40,
  px: 1.5,
  borderRadius: '12px',
  border: '1px solid',
  borderColor: 'divider',
  bgcolor: 'background.paper',
  fontSize: 13.5,
  '&.Mui-focused': { borderColor: 'primary.main' },
} as const;

const onlyDigits = (text: string) => text.replace(/\D/g, '');

/** Un control con su nombre encima: ningún filtro queda sin decir qué es. */
function Labeled({
  label,
  htmlFor,
  sx,
  children,
}: {
  label: string;
  htmlFor?: string;
  sx?: SxProps<Theme>;
  children: ReactNode;
}) {
  return (
    <Box sx={{ minWidth: 0, ...sx }}>
      <Typography
        component="label"
        htmlFor={htmlFor}
        sx={{ display: 'block', mb: 0.5, fontSize: 12, fontWeight: 600, color: 'text.secondary' }}
      >
        {label}
      </Typography>
      {children}
    </Box>
  );
}

/**
 * Filtros del mapa en un solo renglón. En teléfono sólo queda el buscador a la
 * vista; el resto se abre con «Más filtros» para dejarle el alto al mapa.
 */
export function StoresMapFilters({ value, activeCount, onChange, onClear }: Props) {
  const [showMore, setShowMore] = useState(false);
  const hiddenOnPhone = activeCount - (value.search.trim() ? 1 : 0);

  return (
    <PanelCard
      aria-label="Filtros del mapa"
      sx={{
        px: 2,
        py: 1.5,
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'flex-end',
        gap: 1.5,
      }}
    >
      <Labeled
        label="Buscar tienda"
        htmlFor="stores-map-search"
        sx={{ flex: { xs: '1 1 140px', sm: '1 1 220px' } }}
      >
        <InputBase
          id="stores-map-search"
          type="search"
          value={value.search}
          onChange={(e) => onChange({ search: e.target.value })}
          placeholder="Escribe el nombre…"
          sx={{ ...inputSx, width: '100%' }}
        />
      </Labeled>

      <Box sx={{ display: { xs: 'block', sm: 'none' } }}>
        <FilterPill
          label={hiddenOnPhone > 0 ? `Más filtros (${hiddenOnPhone})` : 'Más filtros'}
          active={showMore}
          onClick={() => setShowMore((open) => !open)}
        />
      </Box>

      {/* En pantallas anchas la caja «desaparece» y sus hijos se acomodan en el mismo renglón. */}
      <Box
        sx={{
          display: { xs: showMore ? 'flex' : 'none', sm: 'contents' },
          flexWrap: 'wrap',
          alignItems: 'flex-end',
          gap: 1.5,
          width: '100%',
        }}
      >
        <Labeled label="Estado">
          <Segmented<StatusFilter>
            ariaLabel="Estado de la tienda"
            value={value.status}
            onChange={(status) => onChange({ status })}
            options={STATUS_OPTIONS}
          />
        </Labeled>

        <Labeled
          label="Cantidad de clientes"
          htmlFor="stores-map-min"
        >
          <Stack
            direction="row"
            alignItems="center"
            gap={1}
          >
            <InputBase
              id="stores-map-min"
              value={value.minCustomers}
              onChange={(e) => onChange({ minCustomers: onlyDigits(e.target.value) })}
              placeholder="Desde"
              inputProps={{ inputMode: 'numeric', 'aria-label': 'Clientes, desde' }}
              sx={{ ...inputSx, width: 100 }}
            />
            <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>a</Typography>
            <InputBase
              value={value.maxCustomers}
              onChange={(e) => onChange({ maxCustomers: onlyDigits(e.target.value) })}
              placeholder="Hasta"
              inputProps={{ inputMode: 'numeric', 'aria-label': 'Clientes, hasta' }}
              sx={{ ...inputSx, width: 100 }}
            />
          </Stack>
        </Labeled>
      </Box>

      {activeCount > 0 && (
        <Button
          onClick={onClear}
          sx={{
            minHeight: 40,
            px: 1,
            fontSize: 13,
            fontWeight: 600,
            color: 'text.secondary',
            textTransform: 'none',
            whiteSpace: 'nowrap',
          }}
        >
          Quitar filtros
        </Button>
      )}
    </PanelCard>
  );
}
