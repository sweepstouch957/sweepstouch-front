'use client';

import {
  EmptyBlock,
  PanelCard,
  panelDivider,
  StatusPill,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { alpha, Box, ButtonBase, Typography, type Theme } from '@mui/material';
import { useState } from 'react';
import { formatDay, formatTime } from './agenda-dates';
import { KIND_LABEL, statusMeta, type AgendaItem, type StatusFilter } from './agenda-model';

const PAGE_SIZE = 20;

/** En pantallas angostas cada cita es una tarjeta de dos renglones; en escritorio, una fila de tabla. */
const rowLayout = {
  display: 'grid',
  alignItems: 'center',
  columnGap: 2,
  rowGap: 0.5,
  px: 2.25,
  gridTemplateColumns: {
    xs: 'minmax(0, 1fr) auto',
    lg: 'minmax(0, 1.6fr) minmax(0, 1.6fr) minmax(0, 1fr) 150px 90px',
  },
  gridTemplateAreas: {
    xs: '"who status" "when when"',
    lg: '"who when kind status open"',
  },
} as const;

const onlyWide = { display: { xs: 'none', lg: 'block' } } as const;
const line = (theme: Theme) => `1px solid ${panelDivider(theme)}`;

const EMPTY: Record<StatusFilter, { title: string; hint: string }> = {
  all: {
    title: 'Todavía no hay citas',
    hint: 'Cuando una tienda pida una cita o una demostración, aparece aquí.',
  },
  confirmed: {
    title: 'No hay citas confirmadas',
    hint: 'Toca «Todas» para ver también las que faltan por confirmar.',
  },
  pending: {
    title: 'No hay nada por confirmar',
    hint: 'Toca «Todas» para ver todas las citas.',
  },
};

function HeaderRow() {
  return (
    <Box
      aria-hidden
      sx={{
        ...rowLayout,
        display: { xs: 'none', lg: 'grid' },
        py: 1.1,
        fontSize: 11,
        fontWeight: 700,
        letterSpacing: '0.06em',
        textTransform: 'uppercase',
        color: 'text.secondary',
        bgcolor: (theme) => alpha(theme.palette.text.primary, 0.03),
        borderBottom: line,
      }}
    >
      <span>Tienda</span>
      <span>Fecha y hora</span>
      <span>Tipo</span>
      <span>Estado</span>
    </Box>
  );
}

function AppointmentRow({ item, onOpen }: { item: AgendaItem; onOpen: () => void }) {
  const status = statusMeta(item.status);
  return (
    <Box
      component="li"
      sx={{ borderBottom: line, '&:last-of-type': { borderBottom: 0 } }}
    >
      <ButtonBase
        onClick={onOpen}
        aria-label={`Ver detalles de la cita con ${item.name}`}
        sx={{
          ...rowLayout,
          width: '100%',
          py: 1.4,
          textAlign: 'left',
          fontFamily: 'inherit',
          '&:hover': { bgcolor: 'action.hover' },
          '&.Mui-focusVisible': {
            outline: '2px solid',
            outlineColor: 'primary.main',
            outlineOffset: -2,
          },
        }}
      >
        <Box sx={{ gridArea: 'who', minWidth: 0 }}>
          <Typography
            component="span"
            noWrap
            sx={{ display: 'block', fontSize: 13.5, fontWeight: 700 }}
          >
            {item.name || 'Tienda sin nombre'}
          </Typography>
          <Typography
            component="span"
            noWrap
            sx={{ display: 'block', fontSize: 12.5, color: 'text.secondary' }}
          >
            {item.contact || 'Sin contacto'}
          </Typography>
        </Box>

        <Typography
          component="span"
          sx={{ gridArea: 'when', fontSize: 13, color: 'text.secondary' }}
        >
          {formatDay(item.date)} · {formatTime(item.time)}
        </Typography>

        <Typography
          component="span"
          sx={{ ...onlyWide, gridArea: 'kind', fontSize: 13, color: 'text.secondary' }}
        >
          {KIND_LABEL[item.source]}
        </Typography>

        <Box sx={{ gridArea: 'status', justifySelf: { xs: 'end', lg: 'start' } }}>
          <StatusPill
            label={status.label}
            tone={status.tone}
          />
        </Box>

        <Typography
          component="span"
          sx={{
            ...onlyWide,
            gridArea: 'open',
            fontSize: 12.5,
            fontWeight: 700,
            color: 'primary.main',
            textAlign: 'right',
          }}
        >
          Ver detalles
        </Typography>
      </ButtonBase>
    </Box>
  );
}

type Props = {
  items: AgendaItem[];
  /** Sólo decide qué decir cuando no queda ninguna cita. */
  filter: StatusFilter;
  onOpen: (item: AgendaItem) => void;
};

/** Citas y solicitudes: tocar una fila abre el panel con sus detalles. */
export default function AppointmentsTable({ items, filter, onOpen }: Props) {
  // Arranca con 20 y crece con «Ver más»: cien solicitudes no son cien filas de scroll.
  const [shown, setShown] = useState(PAGE_SIZE);
  const hidden = Math.max(items.length - shown, 0);

  if (items.length === 0) {
    return (
      <PanelCard aria-label="Citas y solicitudes">
        <EmptyBlock {...EMPTY[filter]} />
      </PanelCard>
    );
  }

  return (
    <PanelCard aria-label="Citas y solicitudes">
      <HeaderRow />
      <Box
        component="ul"
        sx={{ m: 0, p: 0, listStyle: 'none' }}
      >
        {items.slice(0, shown).map((item) => (
          <AppointmentRow
            key={item.id}
            item={item}
            onOpen={() => onOpen(item)}
          />
        ))}
      </Box>
      {hidden > 0 && (
        <ButtonBase
          onClick={() => setShown(shown + PAGE_SIZE)}
          sx={{
            width: '100%',
            py: 1.25,
            borderTop: line,
            fontFamily: 'inherit',
            fontSize: 13,
            fontWeight: 700,
            color: 'primary.main',
            '&:hover': { bgcolor: 'action.hover' },
          }}
        >
          Ver más ({hidden} sin mostrar)
        </ButtonBase>
      )}
    </PanelCard>
  );
}
