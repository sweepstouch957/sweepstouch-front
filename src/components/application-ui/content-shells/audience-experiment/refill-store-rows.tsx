'use client';

import {
  panelDivider,
  StatusPill,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import {
  rowActionSx,
  tableSx,
} from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import type { AudienceRefillRow } from '@/services/audienceExperiment.service';
import {
  Box,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  type Theme,
} from '@mui/material';
import { num } from './refill-model';

/** Lo que reciben la tabla y las tarjetas: las mismas filas, dibujadas distinto. */
export type RefillStoreRowsProps = {
  stores: AudienceRefillRow[];
  /** Hay un «quitar» en camino: no se lanza otro encima. */
  undoing: boolean;
  onUndo: (store: AudienceRefillRow) => void;
};

/** Ya se le repuso todo lo que le tocaba este mes. */
const isCovered = (store: AudienceRefillRow) => store.quota > 0 && store.remaining === 0;

const signed = (n: number, sign: '+' | '−') => (n ? `${sign}${num(n)}` : '0');

function UndoButton({
  store,
  undoing,
  onUndo,
}: {
  store: AudienceRefillRow;
} & Pick<RefillStoreRowsProps, 'undoing' | 'onUndo'>) {
  if (store.added <= 0) return null;
  return (
    <Button
      color="inherit"
      disabled={undoing}
      onClick={() => onUndo(store)}
      aria-label={`Quitar los clientes repuestos a ${store.name}`}
      sx={{ ...rowActionSx, color: 'text.secondary', '&:hover': { color: 'error.main' } }}
    >
      Quitar repuestos
    </Button>
  );
}

/** La lista en pantallas anchas: una fila por tienda. */
export function RefillStoresTable({ stores, undoing, onUndo }: RefillStoreRowsProps) {
  return (
    <TableContainer>
      <Table
        sx={{
          minWidth: 820,
          ...tableSx,
          '& th, & td': { ...tableSx['& th, & td'], px: 1.25 },
          '& tr > :first-of-type': { pl: 2.25 },
        }}
      >
        <TableHead>
          <TableRow>
            <TableCell scope="col">Tienda</TableCell>
            <TableCell
              scope="col"
              className="num"
            >
              Clientes hoy
            </TableCell>
            <TableCell
              scope="col"
              className="num"
            >
              Perdidos
            </TableCell>
            <TableCell
              scope="col"
              className="num"
            >
              A reponer
            </TableCell>
            <TableCell
              scope="col"
              className="num"
            >
              Repuestos
            </TableCell>
            <TableCell
              scope="col"
              className="num"
            >
              Faltan
            </TableCell>
            <TableCell
              scope="col"
              className="num"
            >
              Tocan hoy
            </TableCell>
            <TableCell scope="col">Acciones</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {stores.map((store) => (
            <TableRow key={store.storeId}>
              <TableCell
                component="th"
                scope="row"
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
                  <Typography
                    sx={{ maxWidth: 260, fontSize: 13.5, fontWeight: 700 }}
                    title={store.name}
                    noWrap
                  >
                    {store.name}
                  </Typography>
                  {isCovered(store) && (
                    <StatusPill
                      label="Completa"
                      tone="success"
                    />
                  )}
                </Box>
              </TableCell>
              <TableCell className="num">{num(store.audience)}</TableCell>
              <TableCell className="num">{signed(store.purged, '−')}</TableCell>
              <TableCell className="num">{num(store.quota)}</TableCell>
              <TableCell className="num">{signed(store.added, '+')}</TableCell>
              <TableCell className="num">{num(store.remaining)}</TableCell>
              <TableCell
                className="num"
                sx={{ fontWeight: 700 }}
              >
                {store.today ? `+${num(store.today)}` : 'Nada'}
              </TableCell>
              <TableCell>
                <UndoButton
                  store={store}
                  undoing={undoing}
                  onUndo={onUndo}
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography
        component="dt"
        sx={{ fontSize: 11.5, color: 'text.secondary' }}
      >
        {label}
      </Typography>
      <Typography
        component="dd"
        sx={{ m: 0, fontSize: 13.5, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}
      >
        {value}
      </Typography>
    </Box>
  );
}

/** La lista en el teléfono: una tarjeta por tienda, sin tabla que arrastrar de lado. */
export function RefillStoreCards({ stores, undoing, onUndo }: RefillStoreRowsProps) {
  return (
    <Box
      component="ul"
      sx={{ listStyle: 'none', m: 0, p: 0 }}
    >
      {stores.map((store) => (
        <Box
          component="li"
          key={store.storeId}
          sx={{
            px: 2,
            py: 1.5,
            display: 'flex',
            flexDirection: 'column',
            gap: 0.75,
            borderBottom: (t: Theme) => `1px solid ${panelDivider(t)}`,
            '&:last-of-type': { borderBottom: 0 },
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography
              component="h3"
              sx={{
                m: 0,
                flex: 1,
                minWidth: 0,
                fontSize: 14,
                fontWeight: 700,
                overflowWrap: 'anywhere',
              }}
            >
              {store.name}
            </Typography>
            {isCovered(store) && (
              <StatusPill
                label="Completa"
                tone="success"
              />
            )}
          </Box>
          <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>
            Tiene {num(store.audience)} clientes · perdió {num(store.purged)} este mes
          </Typography>
          <Box
            component="dl"
            sx={{ m: 0, display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 1 }}
          >
            <Figure
              label="A reponer"
              value={num(store.quota)}
            />
            <Figure
              label="Repuestos"
              value={num(store.added)}
            />
            <Figure
              label="Faltan"
              value={num(store.remaining)}
            />
            <Figure
              label="Tocan hoy"
              value={store.today ? `+${num(store.today)}` : 'Nada'}
            />
          </Box>
          <Box sx={{ ml: -1 }}>
            <UndoButton
              store={store}
              undoing={undoing}
              onUndo={onUndo}
            />
          </Box>
        </Box>
      ))}
    </Box>
  );
}
