'use client';

import { tableSx } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import type { Store } from '@/services/store.service';
import {
  Autocomplete,
  Box,
  createFilterOptions,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
} from '@mui/material';
import { useState } from 'react';
import { centsToUsd, formatNumber } from './format';
import { MonitorCard } from './monitor-ui';
import { useAllStores, useStoreSnapshot, type StoreMetrics } from './use-store-monitor';

const ROWS: { key: keyof StoreMetrics; label: string; format?: (value: number) => string }[] = [
  { key: 'links', label: 'Enlaces enviados' },
  { key: 'clicks', label: 'Clics en los enlaces' },
  { key: 'lists', label: 'Listas de compra' },
  { key: 'paid', label: 'Pedidos pagados' },
  { key: 'customers', label: 'Clientes' },
  { key: 'sales', label: 'Ventas netas', format: centsToUsd },
];

// El catálogo es largo: la lista desplegable pinta 50 tiendas a la vez como mucho.
const filterStores = createFilterOptions<Store>({
  limit: 50,
  stringify: (store) => store?.name || store?.slug || '',
});

const winnerSx = { fontWeight: 700, color: 'primary.main' } as const;

/** La tienda elegida arriba frente a otra, número por número. Gana el dato en rosado. */
export default function StoreCompare({ store }: { store: Store }) {
  const { data: stores = [] } = useAllStores();
  const [other, setOther] = useState<Store | null>(null);
  const mine = useStoreSnapshot(store);
  const theirs = useStoreSnapshot(other);

  return (
    <MonitorCard
      title="Comparar con otra tienda"
      hint="Números de siempre de las dos tiendas, lado a lado. El más alto de cada fila va en rosado."
      action={
        <Autocomplete
          size="small"
          options={stores}
          filterOptions={filterStores}
          value={other}
          onChange={(_, next) => setOther(next)}
          getOptionLabel={(option) => option?.name || option?.slug || ''}
          isOptionEqualToValue={(option, selected) => option._id === selected._id}
          noOptionsText="No se encontró ninguna tienda"
          clearText="Quitar tienda"
          openText="Abrir"
          closeText="Cerrar"
          sx={{ width: { xs: '100%', sm: 260 } }}
          renderInput={(params) => (
            <TextField
              {...params}
              label="Comparar con"
              placeholder="Elige otra tienda"
              InputLabelProps={{ ...params.InputLabelProps, shrink: true }}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: '12px', fontSize: 13.5 } }}
            />
          )}
        />
      }
    >
      <Box sx={{ overflowX: 'auto' }}>
        <Table sx={tableSx}>
          <TableHead>
            <TableRow>
              <TableCell>Qué se compara</TableCell>
              <TableCell className="num">{store.name}</TableCell>
              <TableCell className="num">{other?.name || 'Otra tienda'}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {ROWS.map((row) => {
              const a = mine.metrics[row.key];
              const b = theirs.metrics[row.key];
              const format = row.format || formatNumber;
              return (
                <TableRow key={row.key}>
                  <TableCell className="soft">{row.label}</TableCell>
                  <TableCell
                    className="num"
                    sx={a > b ? winnerSx : undefined}
                  >
                    {mine.loading ? '…' : format(a)}
                  </TableCell>
                  <TableCell
                    className="num"
                    sx={other && b > a ? winnerSx : undefined}
                  >
                    {!other ? '—' : theirs.loading ? '…' : format(b)}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Box>
    </MonitorCard>
  );
}
