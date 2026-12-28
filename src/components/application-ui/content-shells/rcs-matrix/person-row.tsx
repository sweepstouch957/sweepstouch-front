'use client';

import { StatusPill } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { centsToUsd, contactLinks } from '@/services/rcs-matrix.service';
import type { ShopperPhoneStatus } from '@/services/shopper-whatsapp.service';
import ChevronRightRounded from '@mui/icons-material/ChevronRightRounded';
import DoneAllRounded from '@mui/icons-material/DoneAllRounded';
import WhatsApp from '@mui/icons-material/WhatsApp';
import { Box, Checkbox, Typography } from '@mui/material';
import React from 'react';
import { dateTimeShort, splitStoreTitle, waitingLabel } from './constants';
import type { PersonRow as Person } from './matrix-model';
import { IconAction, Initial } from './ui';
import { WA_META, waState } from './whatsapp-bot';

/** Más de 2 horas sin atender: se marca para que salte a la vista. */
const URGENT_MINUTES = 120;

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

interface Props {
  person: Person;
  selected: boolean;
  checked: boolean;
  /** Lo que pasó con el WhatsApp automático de esta persona. */
  status?: ShopperPhoneStatus;
  onSelect: (p: Person) => void;
  onToggleCheck: (key: string) => void;
  onAttend: (keys: string[]) => void;
}

/** Una persona de la lista: quién es, qué contestó, qué tiene y cómo se le contacta. */
function PersonRowImpl({
  person: p,
  selected,
  checked,
  status,
  onSelect,
  onToggleCheck,
  onAttend,
}: Props) {
  const links = p.phone ? contactLinks(p.phone) : null;
  const done = p.queue === 'done';
  const urgent = !done && p.waitMinutes >= URGENT_MINUTES;
  const answer = waState(status);

  return (
    <Box
      data-person={p.key}
      onClick={() => onSelect(p)}
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 1.25,
        px: 1.25,
        py: 1,
        borderRadius: '14px',
        cursor: 'pointer',
        bgcolor: 'background.paper',
        border: '1px solid',
        borderColor: selected ? 'primary.main' : 'divider',
        '&:hover': { borderColor: 'primary.light' },
      }}
    >
      <Checkbox
        size="small"
        checked={checked}
        onClick={(e) => e.stopPropagation()}
        onChange={() => onToggleCheck(p.key)}
        inputProps={{ 'aria-label': `Seleccionar a ${p.name}` }}
        sx={{ p: 0.5 }}
      />
      <Initial name={p.name} />

      <Box sx={{ flex: '1 1 170px', minWidth: 0 }}>
        <Typography
          sx={{ fontSize: 13.5, fontWeight: 700 }}
          noWrap
        >
          {p.name}
        </Typography>
        <Typography
          sx={{ fontSize: 12, color: 'text.secondary' }}
          noWrap
        >
          {splitStoreTitle(p.storeName).title} · {dateTimeShort(p.lead.createdAt)}
        </Typography>
        {/* Lo que contestó, en la propia fila: es la razón por la que se llama
            a esta persona y no a otra. */}
        {answer !== 'unsent' && (
          <Box sx={{ mt: 0.5, display: 'flex', alignItems: 'center', gap: 0.75, minWidth: 0 }}>
            <StatusPill
              label={WA_META[answer].label}
              tone={WA_META[answer].tone}
            />
            {status?.text ? (
              <Typography
                sx={{ fontSize: 12, color: 'text.secondary', fontStyle: 'italic', minWidth: 0 }}
                noWrap
              >
                “{status.text}”
              </Typography>
            ) : null}
          </Box>
        )}
      </Box>

      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 0.5 }}>
        {p.orders > 0 && (
          <StatusPill label={`${count(p.orders, 'pedido', 'pedidos')} · ${centsToUsd(p.cents)}`} />
        )}
        {p.lists > 0 && <StatusPill label={count(p.lists, 'lista', 'listas')} />}
        <StatusPill
          label={done ? 'Terminado' : `Hace ${waitingLabel(p.waitMinutes)}`}
          tone={urgent ? 'warning' : 'neutral'}
        />
      </Box>

      <Box
        onClick={(e) => e.stopPropagation()}
        sx={{ ml: 'auto', display: 'flex', gap: 0.5 }}
      >
        {links && (
          <IconAction
            label="Abrir su WhatsApp (tecla W)"
            href={links.whatsapp}
            target="_blank"
            rel="noopener"
            color="success.main"
          >
            <WhatsApp sx={{ fontSize: 18 }} />
          </IconAction>
        )}
        <IconAction
          label="Marcar como atendida (tecla E)"
          onClick={() => onAttend([p.key])}
        >
          <DoneAllRounded sx={{ fontSize: 18 }} />
        </IconAction>
        <IconAction
          label="Ver su ficha, sus pedidos y cómo contactarle"
          onClick={() => onSelect(p)}
        >
          <ChevronRightRounded sx={{ fontSize: 18 }} />
        </IconAction>
      </Box>
    </Box>
  );
}

export const PersonRow = React.memo(PersonRowImpl);
