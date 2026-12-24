'use client';

/**
 * La lista de trabajo: una fila por PERSONA (no por pedido). A quien tiene dos
 * pedidos y una lista se le llama una vez. Arriba, una pestaña por grupo con su
 * contador; abajo, los grupos en el orden en que se atienden.
 */

import {
  EmptyBlock,
  kitButton,
  PanelCard,
  panelDivider,
  Segmented,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { ShopperPhoneStatus } from '@/services/shopper-whatsapp.service';
import CloseRounded from '@mui/icons-material/CloseRounded';
import { Box, Button, MenuItem, Stack, TextField, Typography } from '@mui/material';
import React, { useMemo, useRef, useState } from 'react';
import { QUEUE_META } from './constants';
import { peopleByQueue, QUEUE_ORDER, type PersonRow as Person, type QueueKey } from './matrix-model';
import { PersonRow } from './person-row';
import { IconAction, quietButtonSx } from './ui';
import { useQueueKeyboard } from './use-queue-keyboard';

/** Filas por grupo en el primer pintado. */
const PAGE = 40;

/**
 * Orden de la lista. Por defecto lo MÁS NUEVO arriba: con "lo más urgente" (lo que
 * más espera) lo que acababa de entrar quedaba al fondo y nadie lo veía.
 */
type SortKey = 'newest' | 'oldest' | 'urgent';
const SORT_LABEL: Record<SortKey, string> = {
  newest: 'Lo más nuevo primero',
  oldest: 'Lo más viejo primero',
  urgent: 'Lo más urgente primero',
};
/** Lo último que hizo la persona (sus filas vienen de la más nueva a la más vieja). */
const lastAt = (p: Person) => p.rows[0]?.createdAt ?? '';

type Tab = QueueKey | 'all';

interface Props {
  people: Person[];
  selectedKey: string;
  onSelect: (p: Person) => void;
  checked: Set<string>;
  onToggleCheck: (key: string) => void;
  onCheckMany: (keys: string[]) => void;
  onClearChecks: () => void;
  /** Marcar como atendidas (marca local, ver attended.ts). */
  onAttend: (keys: string[]) => void;
  onBulkSend: (people: Person[]) => void;
  /** Qué pasó con el WhatsApp de cada persona: sin eso la fila no dice si contestó. */
  waOf: (p: Person) => ShopperPhoneStatus | undefined;
}

export function PersonQueue({
  people,
  selectedKey,
  onSelect,
  checked,
  onToggleCheck,
  onCheckMany,
  onClearChecks,
  onAttend,
  onBulkSend,
  waOf,
}: Props): React.JSX.Element {
  const [tab, setTab] = useState<Tab>('all');
  const [sort, setSort] = useState<SortKey>('newest');
  // Cuántas filas se muestran por grupo. Montar 800 tarjetas de una trababa la
  // pantalla entera; con el tope, el primer pintado es instantáneo y el resto
  // se pide con "Ver más".
  const [limits, setLimits] = useState<Record<string, number>>({});

  const tabs = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of people) counts[p.queue] = (counts[p.queue] || 0) + 1;
    const withPeople = QUEUE_ORDER.filter((key) => counts[key] > 0);
    return [
      { value: 'all' as Tab, label: `Todas · ${people.length}` },
      ...withPeople.map((key) => ({ value: key as Tab, label: `${QUEUE_META[key].label} · ${counts[key]}` })),
    ];
  }, [people]);

  const shown = useMemo(() => {
    const list = tab === 'all' ? people : people.filter((p) => p.queue === tab);
    // "urgent" es el orden que ya trae groupByPerson; los otros van por la última actividad.
    if (sort === 'urgent') return list;
    const dir = sort === 'newest' ? -1 : 1;
    return [...list].sort((a, b) => (lastAt(a) < lastAt(b) ? -dir : lastAt(a) > lastAt(b) ? dir : 0));
  }, [people, tab, sort]);

  const groups = useMemo(
    () =>
      peopleByQueue(shown).map((group) => ({
        key: group.key,
        total: group.people.length,
        people: group.people.slice(0, limits[group.key] ?? PAGE),
      })),
    [shown, limits]
  );
  const visible = useMemo(() => groups.flatMap((g) => g.people), [groups]);

  const listRef = useRef<HTMLDivElement>(null);
  useQueueKeyboard({ rows: visible, selectedKey, onSelect, onAttend, listRef });

  return (
    <PanelCard
      aria-label="Personas por atender"
      // `visible`: la barra de selección se queda pegada abajo mientras se baja por la lista.
      sx={{ overflow: 'visible' }}
    >
      <Box
        sx={{
          px: 2,
          py: 1.5,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 1.25,
          borderBottom: (t) => `1px solid ${panelDivider(t)}`,
        }}
      >
        <Box sx={{ flex: '1 1 220px', minWidth: 0 }}>
          <Typography
            component="h2"
            sx={{ m: 0, fontSize: 14.5, fontWeight: 700 }}
          >
            {tab === 'all' ? 'Personas por atender' : QUEUE_META[tab].label}
          </Typography>
          <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
            {tab === 'all'
              ? 'Toca a una persona para ver sus pedidos y cómo contactarla.'
              : QUEUE_META[tab].hint}
          </Typography>
        </Box>
        <TextField
          select
          size="small"
          label="Ordenar"
          value={sort}
          onChange={(e) => setSort(e.target.value as SortKey)}
          sx={{
            flex: '0 1 220px',
            minWidth: 190,
            '& .MuiOutlinedInput-root': { borderRadius: '12px', fontSize: 13 },
          }}
        >
          {(Object.keys(SORT_LABEL) as SortKey[]).map((key) => (
            <MenuItem
              key={key}
              value={key}
              sx={{ fontSize: 13 }}
            >
              {SORT_LABEL[key]}
            </MenuItem>
          ))}
        </TextField>
        <Box sx={{ flex: '1 1 100%', minWidth: 0 }}>
          <Segmented
            ariaLabel="Qué falta hacer"
            value={tab}
            onChange={setTab}
            options={tabs}
          />
        </Box>
      </Box>

      <Box
        ref={listRef}
        sx={{ p: { xs: 1.25, sm: 2 } }}
      >
        {groups.length === 0 ? (
          <EmptyBlock
            title="No hay nadie por atender aquí"
            hint="Prueba con otro período, otra tienda o quita los filtros."
          />
        ) : (
          <Stack gap={2.25}>
            {groups.map((group) => {
              const keys = group.people.map((p) => p.key);
              const allChecked = keys.every((key) => checked.has(key));
              return (
                <Stack
                  key={group.key}
                  component="section"
                  aria-label={QUEUE_META[group.key].label}
                  gap={0.75}
                >
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 1, px: 0.5 }}>
                    <Typography sx={{ fontSize: 13, fontWeight: 700 }}>
                      {QUEUE_META[group.key].label} · {group.total}
                    </Typography>
                    <Typography sx={{ flex: '1 1 200px', minWidth: 0, fontSize: 12, color: 'text.secondary' }}>
                      {QUEUE_META[group.key].hint}
                    </Typography>
                    <Button
                      onClick={() => onCheckMany(keys)}
                      sx={quietButtonSx}
                    >
                      {allChecked ? 'Quitar selección' : 'Seleccionar todas'}
                    </Button>
                  </Box>

                  {group.people.map((p) => (
                    <PersonRow
                      key={p.key}
                      person={p}
                      selected={p.key === selectedKey}
                      checked={checked.has(p.key)}
                      status={waOf(p)}
                      onSelect={onSelect}
                      onToggleCheck={onToggleCheck}
                      onAttend={onAttend}
                    />
                  ))}

                  {group.total > group.people.length && (
                    <Button
                      onClick={() =>
                        setLimits((prev) => ({ ...prev, [group.key]: (prev[group.key] ?? PAGE) + PAGE }))
                      }
                      sx={{ ...kitButton.outline, alignSelf: 'center' }}
                    >
                      Ver {Math.min(PAGE, group.total - group.people.length)} más de {group.total}
                    </Button>
                  )}
                </Stack>
              );
            })}

            <Typography
              sx={{ display: { xs: 'none', md: 'block' }, fontSize: 12, color: 'text.secondary', textAlign: 'center' }}
            >
              Con el teclado: <b>J</b> y <b>K</b> para moverte, <b>E</b> para marcar como atendida y{' '}
              <b>W</b> para abrir su WhatsApp.
            </Typography>
          </Stack>
        )}
      </Box>

      {/* Barra de selección: aparece sólo cuando hay personas marcadas */}
      {checked.size > 0 && (
        <Box
          role="region"
          aria-label="Personas seleccionadas"
          sx={{
            position: 'sticky',
            bottom: 12,
            zIndex: 2,
            mx: 'auto',
            mb: 1.5,
            width: 'fit-content',
            maxWidth: 'calc(100% - 24px)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 1,
            px: 1.5,
            py: 1,
            borderRadius: '16px',
            bgcolor: 'background.paper',
            border: '1px solid',
            borderColor: 'primary.main',
            boxShadow: '0 8px 28px rgba(15, 23, 42, 0.14)',
          }}
        >
          <Typography sx={{ fontSize: 13, fontWeight: 700 }}>
            {checked.size} {checked.size === 1 ? 'seleccionada' : 'seleccionadas'}
          </Typography>
          <Button
            onClick={() => onBulkSend(people.filter((p) => checked.has(p.key)))}
            sx={kitButton.outline}
          >
            Enviarles el WhatsApp
          </Button>
          <Button
            onClick={() => onAttend([...checked])}
            sx={kitButton.outline}
          >
            Marcar como atendidas
          </Button>
          <IconAction
            label="Quitar la selección"
            onClick={onClearChecks}
          >
            <CloseRounded sx={{ fontSize: 18 }} />
          </IconAction>
        </Box>
      )}
    </PanelCard>
  );
}
