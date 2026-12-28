'use client';

/**
 * Columna de tiendas: el primer filtro de la pantalla.
 *
 * Vienen ordenadas por dónde hay más trabajo: la tienda con pedidos pagados sin
 * aprobar va primero. Cada fila dice cuánta gente hay ahí, así se elige por
 * carga y no por orden alfabético.
 */

import {
  PanelCard,
  SectionHeader,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { textHas } from '@/utils/text';
import StorefrontRounded from '@mui/icons-material/StorefrontRounded';
import { alpha, Avatar, Box, Stack, Typography } from '@mui/material';
import React, { useMemo, useState } from 'react';
import { headerOffset } from 'src/theme/utils';
import { splitStoreTitle } from './constants';
import { SearchField } from './ui';
import type { StoreInfo } from './use-matrix-data';

/** Iniciales de la tienda para el cuadrito: "Super Supermarket 31" → "SS". */
function storeAbbr(name: string): string {
  return (
    splitStoreTitle(name)
      .title.split(/\s+/)
      .filter((w) => /[a-zA-ZÁÉÍÓÚÑáéíóúñ]/.test(w))
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? '')
      .join('') || '#'
  );
}

/** 12,480 → "12.5 mil": el número entero no entra y tampoco aporta. */
function shortAudience(n?: number): string {
  if (!n) return '';
  if (n < 1000) return String(n);
  const k = n / 1000;
  return `${k >= 10 ? Math.round(k) : k.toFixed(1).replace('.0', '')} mil`;
}

const ALL = 'all';

function StoreRow({
  slug,
  name,
  peopleCount,
  urgent,
  active,
  meta,
  onSelect,
}: {
  slug: string;
  name: string;
  peopleCount: number;
  urgent: number;
  active: boolean;
  meta?: StoreInfo;
  onSelect: (slug: string) => void;
}) {
  const { title, address } = splitStoreTitle(name);
  const audience = shortAudience(meta?.customerCount);
  const detail = [audience && `${audience} clientes`, urgent ? `${urgent} por aprobar` : address]
    .filter(Boolean)
    .join(' · ');

  return (
    <Box
      component="button"
      type="button"
      aria-pressed={active}
      onClick={() => onSelect(slug)}
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.25,
        width: '100%',
        textAlign: 'left',
        cursor: 'pointer',
        borderRadius: '12px',
        p: 1,
        font: 'inherit',
        // Un <button> nativo trae el color del sistema: sin esto el nombre se pierde.
        color: 'text.primary',
        border: '1px solid',
        borderColor: active ? 'primary.main' : 'transparent',
        bgcolor: (t) => (active ? alpha(t.palette.primary.main, 0.06) : 'transparent'),
        '&:hover': { bgcolor: (t) => (active ? alpha(t.palette.primary.main, 0.09) : t.palette.action.hover) },
        '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main' },
      }}
    >
      {/* El logo identifica la tienda mucho más rápido que dos iniciales;
          sin logo cargado, se cae a las iniciales de siempre. */}
      <Avatar
        src={slug === ALL ? undefined : meta?.image || undefined}
        variant="rounded"
        sx={{
          width: 36,
          height: 36,
          flexShrink: 0,
          borderRadius: '10px',
          fontSize: 12,
          fontWeight: 700,
          bgcolor: 'action.hover',
          color: active ? 'primary.main' : 'text.secondary',
          '& img': { objectFit: 'contain' },
        }}
      >
        {slug === ALL ? <StorefrontRounded sx={{ fontSize: 18 }} /> : storeAbbr(name)}
      </Avatar>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography
          sx={{ fontSize: 13.5, fontWeight: 650 }}
          noWrap
        >
          {title}
        </Typography>
        {detail && (
          <Typography
            sx={{
              fontSize: 12,
              fontWeight: urgent ? 700 : 400,
              color: urgent ? 'warning.dark' : 'text.secondary',
            }}
            noWrap
          >
            {detail}
          </Typography>
        )}
      </Box>
      <Box
        component="span"
        title={`${peopleCount} ${peopleCount === 1 ? 'persona' : 'personas'}`}
        sx={{
          minWidth: 26,
          height: 22,
          px: 1,
          borderRadius: '7px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 12,
          fontWeight: 700,
          fontVariantNumeric: 'tabular-nums',
          bgcolor: 'action.hover',
          color: 'text.secondary',
        }}
      >
        {peopleCount}
      </Box>
    </Box>
  );
}

const MemoStoreRow = React.memo(StoreRow);

export function StoreRail({
  stores,
  totalPeople,
  value,
  onChange,
  info,
}: {
  /** Tiendas con gente en el período (ya ordenadas por carga). */
  stores: { slug: string; name: string; people: number; urgent: number }[];
  /** Personas de todas las tiendas juntas. */
  totalPeople: number;
  /** Slug seleccionado o 'all'. */
  value: string;
  onChange: (slug: string) => void;
  /** Logo y clientes por slug. Sin esto se cae a las iniciales. */
  info?: Record<string, StoreInfo>;
}): React.JSX.Element {
  const [q, setQ] = useState('');
  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return needle ? stores.filter((s) => textHas(s.name, needle)) : stores;
  }, [stores, q]);
  const totalUrgent = stores.reduce((n, s) => n + s.urgent, 0);

  return (
    <PanelCard
      aria-label="Tiendas"
      // Con muchas tiendas la columna no crece más que la pantalla: se desliza por dentro.
      sx={{ display: 'flex', flexDirection: 'column', maxHeight: `calc(100vh - ${headerOffset} - 24px)` }}
    >
      <SectionHeader
        title="Tiendas"
        hint={totalUrgent ? `${totalUrgent} por aprobar` : `${stores.length} con movimiento`}
      />
      <Box sx={{ px: 1.5, pt: 1.5 }}>
        <SearchField
          value={q}
          onChange={setQ}
          placeholder="Buscar tienda"
          ariaLabel="Buscar tienda"
          sx={{ width: '100%' }}
        />
      </Box>

      <Stack
        gap={0.25}
        sx={{ flex: 1, minHeight: 0, overflowY: 'auto', p: 1 }}
      >
        <MemoStoreRow
          slug={ALL}
          name="Todas las tiendas"
          peopleCount={totalPeople}
          urgent={totalUrgent}
          active={value === ALL}
          onSelect={onChange}
        />
        {shown.map((s) => (
          <MemoStoreRow
            key={s.slug}
            slug={s.slug}
            name={s.name}
            peopleCount={s.people}
            urgent={s.urgent}
            active={value === s.slug}
            meta={info?.[s.slug]}
            onSelect={onChange}
          />
        ))}
        {shown.length === 0 && (
          <Typography sx={{ px: 1, py: 2, fontSize: 12.5, color: 'text.secondary' }}>
            Ninguna tienda se llama así. Prueba con otro nombre.
          </Typography>
        )}
      </Stack>
    </PanelCard>
  );
}
