'use client';

import {
  FilterPill,
  kitButton,
  panelDivider,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { PromoFilters } from '@/services/promo.service';
import {
  Box,
  Button,
  Collapse,
  InputBase,
  MenuItem,
  TextField,
  Typography,
  type Theme,
} from '@mui/material';
import { useEffect, useId, useRef, useState } from 'react';
import { adCountLabel, placeLabel, PROMO_TYPES } from './constants';

/** Lo que el usuario toca. La paginación la maneja el panel, no esta barra. */
export type PromoFilterValues = Omit<PromoFilters, 'page' | 'limit' | 'storeId'>;

const EMPTY: PromoFilterValues = {
  q: '',
  imageUrl: '',
  status: undefined,
  type: undefined,
  category: undefined,
};

const STATES: { value: PromoFilterValues['status']; label: string }[] = [
  { value: undefined, label: 'Todos' },
  { value: 'in_progress', label: 'Activos' },
  { value: 'pending', label: 'Programados' },
  { value: 'completed', label: 'Terminados' },
];

const PLACES = [
  { value: '', label: 'Todos los lugares' },
  ...PROMO_TYPES.map(({ value }) => ({ value, label: placeLabel(value) })),
];

const ORIGINS = [
  { value: '', label: 'Cualquier origen' },
  { value: 'custom', label: 'De una tienda' },
  { value: 'generic', label: 'De sorteo' },
];

const isSet = (v: unknown) => v !== '' && v !== undefined && v !== null;

const fieldSx = {
  '& .MuiOutlinedInput-root': { borderRadius: '12px', fontSize: 13.5 },
} as const;

interface Props {
  value: PromoFilterValues;
  onChange: (next: PromoFilterValues) => void;
  /** Abre «Corregir en todas las tiendas» con el enlace de la imagen ya puesto. */
  onBulkByImage: (imageUrl: string) => void;
  /** Cuántos anuncios coinciden; sin dato todavía no se muestra. */
  resultCount?: number;
}

/**
 * Buscador y filtros del listado general de anuncios, en una fila: título y estado
 * a la vista; lo que se usa de vez en cuando (lugar, origen y el enlace de una imagen
 * que salió mal) queda plegado en «Más filtros».
 *
 * Buscar por el enlace de la imagen no es un capricho: cuando una pieza sale mal en
 * las tablets, el enlace es lo único que se tiene a mano.
 */
export function PromoFiltersBar({ value, onChange, onBulkByImage, resultCount }: Props) {
  const [moreOpen, setMoreOpen] = useState(false);
  const moreId = useId();
  // El texto se escribe local y sube con retardo: sin esto cada tecla dispara una consulta.
  const [q, setQ] = useState(value.q || '');
  const [imageUrl, setImageUrl] = useState(value.imageUrl || '');

  // El retardo lee los filtros de ahora, no los de cuando se empezó a escribir: si en
  // el medio se tocó un estado, no lo pisa.
  const latest = useRef(value);
  useEffect(() => {
    latest.current = value;
  });

  useEffect(() => {
    const id = setTimeout(() => {
      const current = latest.current;
      if (q !== (current.q || '') || imageUrl !== (current.imageUrl || '')) {
        onChange({ ...current, q, imageUrl });
      }
    }, 400);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, imageUrl]);

  const set = (patch: Partial<PromoFilterValues>) => onChange({ ...value, q, imageUrl, ...patch });

  const clear = () => {
    setQ('');
    setImageUrl('');
    onChange(EMPTY);
  };

  const activeCount = Object.values(value).filter(isSet).length;
  const extraCount = [value.type, value.category, value.imageUrl].filter(isSet).length;
  const imageLink = imageUrl.trim();

  return (
    <Box sx={{ borderBottom: (t: Theme) => `1px solid ${panelDivider(t)}` }}>
      <Box sx={{ px: 2, py: 1.5, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.25 }}>
        <InputBase
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar por título del anuncio…"
          inputProps={{ 'aria-label': 'Buscar anuncio' }}
          sx={{
            flex: '1 1 240px',
            height: 40,
            px: 1.75,
            borderRadius: '12px',
            border: '1px solid',
            borderColor: 'divider',
            fontSize: 13.5,
            '&.Mui-focused': { borderColor: 'primary.main' },
          }}
        />
        <Box
          role="group"
          aria-label="Filtrar por estado"
          sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}
        >
          {STATES.map((state) => (
            <FilterPill
              key={state.label}
              label={state.label}
              active={state.value === value.status}
              onClick={() => set({ status: state.value })}
            />
          ))}
        </Box>
        <Button
          aria-expanded={moreOpen}
          aria-controls={moreId}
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
        <Box
          id={moreId}
          sx={{ px: 2, pb: 1.75, display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: 1.25 }}
        >
          <TextField
            size="small"
            select
            label="Dónde se muestra"
            value={value.type || ''}
            onChange={(e) => set({ type: (e.target.value || undefined) as PromoFilterValues['type'] })}
            InputLabelProps={{ shrink: true }}
            SelectProps={{ displayEmpty: true }}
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

          <TextField
            size="small"
            select
            label="De dónde viene"
            value={value.category || ''}
            onChange={(e) =>
              set({ category: (e.target.value || undefined) as PromoFilterValues['category'] })
            }
            InputLabelProps={{ shrink: true }}
            SelectProps={{ displayEmpty: true }}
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
            label="Enlace de una imagen que salió mal"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="Pega aquí el enlace de la imagen"
            InputLabelProps={{ shrink: true }}
            sx={{ ...fieldSx, flex: '999 1 280px', minWidth: 0 }}
          />
          <Button
            disabled={!imageLink}
            onClick={() => onBulkByImage(imageLink)}
            sx={kitButton.outline}
          >
            Corregir en todas las tiendas
          </Button>

          <Typography sx={{ flex: '1 1 100%', fontSize: 12.5, color: 'text.secondary', lineHeight: 1.5 }}>
            Un anuncio de sorteo se copia a todas las tiendas, así que la misma imagen puede estar en
            muchas. Pega su enlace para encontrarlas y usa «Corregir en todas las tiendas» para
            cambiarla o quitarla de una sola vez.
          </Typography>
        </Box>
      </Collapse>

      {activeCount > 0 && (
        <Box sx={{ px: 2, pb: 1.25, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
          {typeof resultCount === 'number' && (
            <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>
              {resultCount === 1
                ? `${adCountLabel(resultCount)} encontrado`
                : `${adCountLabel(resultCount)} encontrados`}
            </Typography>
          )}
          <Button
            onClick={clear}
            sx={{ minWidth: 0, px: 1, fontSize: 12.5, fontWeight: 600, textTransform: 'none' }}
          >
            Quitar filtros
          </Button>
        </Box>
      )}
    </Box>
  );
}
