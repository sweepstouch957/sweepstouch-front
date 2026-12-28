'use client';

import {
  kitButton,
  StatusPill,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { AdminShoppingList } from '@/services/shopping-lists.service';
import { Box, Button, Stack, TableCell, TableRow, Tooltip } from '@mui/material';
import { memo } from 'react';
import { numCell } from '../customers/table-style';
import { fmtDate } from '../shared';
import { isExpired, listStatus } from './constants';

export type ListRowActions = {
  onOpen: (l: AdminShoppingList) => void;
  onValidate: (l: AdminShoppingList) => void;
  onExtend: (l: AdminShoppingList) => void;
  onReopen: (l: AdminShoppingList) => void;
};

type Props = ListRowActions & { list: AdminShoppingList; extending: boolean };

/** Botón chico de fila: mismo estilo del kit, a la altura del renglón. */
const rowButton = { ...kitButton.outline, minHeight: 32, px: 1.25, fontSize: 12.5 } as const;

/** "en 5 h" / "hace 2 d": la fecha sola obligaba a hacer la cuenta. */
export function expiryText(iso?: string | null) {
  if (!iso) return '—';
  const diff = new Date(iso).getTime() - Date.now();
  const abs = Math.abs(diff);
  const n =
    abs < 3600_000
      ? `${Math.max(1, Math.round(abs / 60_000))} min`
      : abs < 86_400_000
        ? `${Math.round(abs / 3600_000)} h`
        : `${Math.round(abs / 86_400_000)} d`;
  return diff >= 0 ? `en ${n}` : `hace ${n}`;
}

/** Una lista de cliente. Clic (o Enter) en la fila = ver productos; las acciones no abren el detalle. */
function ListRow({ list: l, extending, onOpen, onValidate, onExtend, onReopen }: Props) {
  const expired = isExpired(l);
  const validated = l.status === 'validated';
  const status = listStatus(l);
  return (
    <TableRow
      hover
      tabIndex={0}
      sx={{
        cursor: 'pointer',
        '&:focus-visible': {
          outline: '2px solid',
          outlineColor: 'primary.main',
          outlineOffset: -2,
        },
      }}
      onClick={() => onOpen(l)}
      onKeyDown={(e) => e.key === 'Enter' && onOpen(l)}
    >
      <TableCell
        component="th"
        scope="row"
      >
        <Box sx={{ fontWeight: 700 }}>
          {[l.customerName || 'Sin nombre', l.customerPhone].filter(Boolean).join(' · ')}
        </Box>
        <Box sx={{ fontSize: 12, color: 'text.secondary', fontFamily: 'ui-monospace, monospace' }}>
          {l.qrCode}
        </Box>
      </TableCell>
      <TableCell>
        <StatusPill
          label={status.label}
          tone={status.tone}
        />
      </TableCell>
      <TableCell sx={numCell}>
        {validated && l.validatedItems?.length
          ? `${l.validatedItems.length} de ${l.totalItems}`
          : l.totalItems}
      </TableCell>
      <TableCell sx={numCell}>{l.pointsAwarded || 0}</TableCell>
      <TableCell sx={{ whiteSpace: 'nowrap' }}>
        {validated ? (
          <Box
            component="span"
            sx={{ color: 'text.secondary' }}
          >
            {l.validatedAt ? `Validada el ${fmtDate(l.validatedAt)}` : '—'}
          </Box>
        ) : (
          <Tooltip title={fmtDate(l.expiresAt)}>
            <Box
              component="span"
              sx={{ color: expired ? 'text.secondary' : 'text.primary' }}
            >
              {expired ? 'Venció ' : 'Vence '}
              {expiryText(l.expiresAt)}
            </Box>
          </Tooltip>
        )}
      </TableCell>
      <TableCell
        align="right"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <Stack
          direction="row"
          justifyContent="flex-end"
          gap={0.75}
        >
          {!validated && (
            <Tooltip title="Valida todos los productos y le da sus puntos al cliente">
              <Button
                onClick={() => onValidate(l)}
                sx={rowButton}
              >
                Validar
              </Button>
            </Tooltip>
          )}
          {expired && (
            <Tooltip title="Le da 24 horas más desde ahora">
              <span>
                <Button
                  onClick={() => onExtend(l)}
                  disabled={extending}
                  sx={rowButton}
                >
                  {extending ? '…' : '+24 h'}
                </Button>
              </span>
            </Tooltip>
          )}
          {validated && (
            <Tooltip title="Vuelve a quedar por validar">
              <Button
                onClick={() => onReopen(l)}
                sx={rowButton}
              >
                Reabrir
              </Button>
            </Tooltip>
          )}
        </Stack>
      </TableCell>
    </TableRow>
  );
}

export default memo(ListRow);
