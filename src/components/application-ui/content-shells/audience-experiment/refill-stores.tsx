'use client';

import {
  EmptyBlock,
  kitButton,
  PanelCard,
  panelDivider,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import {
  CardHead,
  noteSx,
  useShowMore,
} from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import { formatDate } from '@/components/application-ui/content-shells/store-managment/panel/billing/utils/billingFormatters';
import type { AudienceRefillResult } from '@/services/audienceExperiment.service';
import { Box, Button, InputBase, Typography, useMediaQuery, type Theme } from '@mui/material';
import { useDeferredValue, useState } from 'react';
import { filterStores, monthLabel, num, type RefillTotals } from './refill-model';
import {
  RefillStoreCards,
  RefillStoresTable,
  type RefillStoreRowsProps,
} from './refill-store-rows';

type Props = Pick<RefillStoreRowsProps, 'undoing' | 'onUndo'> & {
  result: AudienceRefillResult;
  totals: RefillTotals;
  /** Por qué no se puede reponer ahora; `null` si sí se puede. */
  blockedReason: string | null;
  running: boolean;
  onRun: () => void;
};

const dividerTop = { borderTop: (t: Theme) => `1px solid ${panelDivider(t)}` } as const;

/** Las tiendas que reciben clientes este mes, con la acción de reponer lo de hoy. */
export default function RefillStores({
  result,
  totals,
  blockedReason,
  running,
  onRun,
  undoing,
  onUndo,
}: Props) {
  const isWide = useMediaQuery((t: Theme) => t.breakpoints.up('md'));
  const Rows = isWide ? RefillStoresTable : RefillStoreCards;

  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search.trim());
  const found = filterStores(result.stores, deferredSearch);
  const more = useShowMore(found, 15);

  const storesToday = totals.storesToday === 1 ? '1 tienda' : `${num(totals.storesToday)} tiendas`;

  return (
    <PanelCard aria-label="Tiendas que reciben clientes">
      <CardHead
        title="Tiendas que reciben clientes"
        hint={
          blockedReason ??
          `Hoy tocan ${num(
            totals.today
          )} clientes para ${storesToday}. Si no lo haces tú, se reponen solos durante el día.`
        }
        action={
          <Button
            disabled={Boolean(blockedReason) || running}
            onClick={onRun}
            sx={kitButton.primary}
          >
            {running ? 'Reponiendo…' : 'Reponer lo de hoy'}
          </Button>
        }
      />

      <Box sx={{ px: 2, py: 1.5, borderBottom: (t: Theme) => `1px solid ${panelDivider(t)}` }}>
        <InputBase
          type="search"
          fullWidth
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar tienda por nombre…"
          inputProps={{ 'aria-label': 'Buscar tienda' }}
          sx={{
            height: 40,
            px: 1.75,
            borderRadius: '12px',
            border: '1px solid',
            borderColor: 'divider',
            fontSize: 13.5,
            '&.Mui-focused': { borderColor: 'primary.main' },
          }}
        />
      </Box>

      {found.length === 0 ? (
        <EmptyBlock
          title={deferredSearch ? 'Ninguna tienda coincide' : 'Ninguna tienda necesita relleno'}
          hint={
            deferredSearch
              ? 'Revisa el nombre o borra la búsqueda.'
              : 'No hay tiendas activas por debajo del tamaño elegido en Ajustes.'
          }
        />
      ) : (
        <Rows
          stores={more.visible}
          undoing={undoing}
          onUndo={onUndo}
        />
      )}

      {more.hidden > 0 && (
        <Box sx={{ px: 2, py: 1.25, ...dividerTop }}>
          <Button
            fullWidth
            onClick={more.showMore}
            sx={kitButton.outline}
          >
            Ver más tiendas (faltan {num(more.hidden)})
          </Button>
        </Box>
      )}

      <Typography sx={{ px: 2.25, py: 1.5, ...noteSx, ...dividerTop }}>
        Mes de {monthLabel(result.period)}; se cuenta lo perdido desde el{' '}
        {formatDate(new Date(result.since))}. «Perdidos» son los clientes que este mes dejaron de
        recibir mensajes: números que ya no funcionan o que pidieron no recibir más. Lo que falta se
        reparte entre los días que quedan del mes. Los clientes repuestos cuentan en la audiencia de
        la tienda y en el costo de sus campañas, pero no reciben mensajes.
      </Typography>
    </PanelCard>
  );
}
