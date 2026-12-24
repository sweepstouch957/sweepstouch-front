'use client';

import { Box, Button, Collapse, MenuItem, TextField } from '@mui/material';
import { useEffect, useState } from 'react';
import { kitButton, Segmented } from '../../content-shells/store-managment/panel-kit';
import type { PromoFilterValues } from './promo-filters';

/** Pestaña = estado del anuncio en el servidor. */
export type AdTab = 'in_progress' | 'pending' | 'completed';

const TABS: { value: AdTab; label: string }[] = [
  { value: 'in_progress', label: 'Activos' },
  { value: 'pending', label: 'Programados' },
  { value: 'completed', label: 'Terminados' },
];

const PLACES = [
  { value: '', label: 'Todos los lugares' },
  { value: 'tablet', label: 'Tablet' },
  { value: 'kiosk', label: 'Kiosko' },
  { value: 'app', label: 'App' },
];

const ORIGINS = [
  { value: '', label: 'Cualquier origen' },
  { value: 'custom', label: 'De esta tienda' },
  { value: 'generic', label: 'De sorteo' },
];

const fieldSx = {
  '& .MuiOutlinedInput-root': { borderRadius: '12px', bgcolor: 'background.paper', fontSize: 13.5 },
} as const;

interface Props {
  value: PromoFilterValues;
  onChange: (next: PromoFilterValues) => void;
  /** Cuántos anuncios hay en cada pestaña; sin dato todavía, la pestaña va sin número. */
  counts?: Record<AdTab, number>;
}

/**
 * Filtros de «Publicidad»: pestañas por estado, búsqueda por título y dónde se
 * muestra. Lo que se usa de vez en cuando (origen, enlace de la imagen) queda
 * plegado en «Más filtros».
 */
export function StoreAdsFilters({ value, onChange, counts }: Props) {
  const [moreOpen, setMoreOpen] = useState(false);
  // El texto se escribe local y sube con retardo: sin esto cada tecla dispara una consulta.
  const [q, setQ] = useState(value.q || '');
  const [imageUrl, setImageUrl] = useState(value.imageUrl || '');

  useEffect(() => {
    const id = setTimeout(() => {
      if (q !== (value.q || '') || imageUrl !== (value.imageUrl || '')) {
        onChange({ ...value, q, imageUrl });
      }
    }, 400);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, imageUrl]);

  const set = (patch: Partial<PromoFilterValues>) => onChange({ ...value, q, imageUrl, ...patch });
  const extraCount = (value.category ? 1 : 0) + (value.imageUrl ? 1 : 0);

  return (
    <Box>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.25 }}>
        <Segmented<AdTab>
          ariaLabel="Estado de los anuncios"
          value={(value.status as AdTab) ?? 'in_progress'}
          onChange={(status) => set({ status })}
          options={TABS.map((tab) => ({
            value: tab.value,
            label: counts ? `${tab.label} ${counts[tab.value]}` : tab.label,
          }))}
        />

        <TextField
          size="small"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar por título…"
          inputProps={{ 'aria-label': 'Buscar anuncio' }}
          sx={{ ...fieldSx, flex: '999 1 220px', minWidth: 0 }}
        />

        <TextField
          size="small"
          select
          value={value.type || ''}
          onChange={(e) => set({ type: (e.target.value || undefined) as PromoFilterValues['type'] })}
          SelectProps={{ displayEmpty: true, inputProps: { 'aria-label': 'Dónde se muestra' } }}
          sx={{ ...fieldSx, flex: '1 1 170px', minWidth: 0 }}
        >
          {PLACES.map((place) => (
            <MenuItem
              key={place.value}
              value={place.value}
              sx={{ fontSize: 13.5 }}
            >
              {place.label}
            </MenuItem>
          ))}
        </TextField>

        <Button
          aria-expanded={moreOpen}
          onClick={() => setMoreOpen((open) => !open)}
          sx={kitButton.outline}
        >
          {extraCount > 0 ? `Más filtros (${extraCount})` : 'Más filtros'}
        </Button>
      </Box>

      <Collapse
        in={moreOpen}
        unmountOnExit
      >
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.25, mt: 1.25 }}>
          <TextField
            size="small"
            select
            value={value.category || ''}
            onChange={(e) =>
              set({ category: (e.target.value || undefined) as PromoFilterValues['category'] })
            }
            SelectProps={{ displayEmpty: true, inputProps: { 'aria-label': 'De dónde viene' } }}
            sx={{ ...fieldSx, flex: '1 1 170px', minWidth: 0 }}
          >
            {ORIGINS.map((origin) => (
              <MenuItem
                key={origin.value}
                value={origin.value}
                sx={{ fontSize: 13.5 }}
              >
                {origin.label}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            size="small"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="Pega el enlace de la imagen que salió mal"
            inputProps={{ 'aria-label': 'Buscar por enlace de la imagen' }}
            sx={{ ...fieldSx, flex: '999 1 280px', minWidth: 0 }}
          />
        </Box>
      </Collapse>
    </Box>
  );
}
