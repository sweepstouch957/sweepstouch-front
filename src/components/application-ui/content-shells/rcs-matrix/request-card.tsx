'use client';

import {
  kitButton,
  StatusPill,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { centsToUsd, type MatrixRow, type OrderDetail } from '@/services/rcs-matrix.service';
import ExpandMoreRounded from '@mui/icons-material/ExpandMoreRounded';
import RemoveShoppingCartRounded from '@mui/icons-material/RemoveShoppingCartRounded';
import { Box, Button, Collapse, LinearProgress, Skeleton, Stack, Typography } from '@mui/material';
import React from 'react';
import { dateTimeShort, nextStage, paymentLabel, statusMeta } from './constants';
import { IconAction, quietButtonSx } from './ui';
import { useOrderActions, type OrderActions } from './use-order-actions';

/** El paso que toca ahora: resalta en rosa sin ser el botón principal de la ficha. */
const nextStepSx = { ...kitButton.outline, borderColor: 'primary.main', color: 'primary.main' } as const;

/** Los productos del pedido, con lo que se hace cuando uno no está. */
function OrderItems({ order, actions }: { order: OrderDetail; actions: OrderActions }) {
  const paid = order.fulfillmentStatus !== 'awaiting_payment';
  return (
    <Box>
      {order.items.map((item, index) => {
        const markedOut = actions.outOfStock.has(item.name);
        const gone =
          item.available === false || (item.refundedCents ?? 0) >= item.lineCents || markedOut;
        return (
          <Box
            key={`${item.name}-${index}`}
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: 0.75,
              py: 0.75,
              borderBottom: '1px solid',
              borderColor: 'divider',
            }}
          >
            <Box sx={{ flex: '1 1 150px', minWidth: 0 }}>
              <Typography
                sx={{
                  fontSize: 13,
                  fontWeight: 600,
                  textDecoration: gone ? 'line-through' : 'none',
                  opacity: gone ? 0.5 : 1,
                }}
                noWrap
              >
                {item.name}
              </Typography>
              <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
                {item.quantity} {item.unit || 'unid.'} · {centsToUsd(item.lineCents)}
              </Typography>
            </Box>
            {/* Marcar agotado sirve igual con el pedido sin pagar: el producto no está
                y hay que sacarlo antes de que otro lo pida. */}
            <IconAction
              label="Se acabó en la tienda: deja de ofrecerse a todos los clientes"
              disabled={actions.busy || markedOut}
              onClick={() => actions.markOutOfStock(item.name)}
            >
              <RemoveShoppingCartRounded sx={{ fontSize: 17 }} />
            </IconAction>
            {!gone && paid && (
              <Button
                disabled={actions.busy}
                onClick={() => actions.refundItem(order, index, item.name)}
                sx={quietButtonSx}
              >
                No había
              </Button>
            )}
          </Box>
        );
      })}
    </Box>
  );
}

/** Lo que falta hacer con el pedido, en el orden en que se hace. */
function OrderSteps({ order, actions }: { order: OrderDetail; actions: OrderActions }) {
  const unpaid = order.fulfillmentStatus === 'awaiting_payment';
  const stage = order.reviewed ? nextStage(order.fulfillmentStatus) : null;
  const closed = ['completed', 'cancelled'].includes(order.fulfillmentStatus);

  return (
    <Stack
      direction="row"
      gap={1}
      flexWrap="wrap"
    >
      {!order.reviewed && !unpaid && (
        <Button
          disabled={actions.busy}
          onClick={() => actions.approve(order)}
          sx={nextStepSx}
        >
          Aprobar pedido
        </Button>
      )}
      {stage && (
        <Button
          disabled={actions.busy}
          onClick={() => actions.advance(order, stage.to)}
          sx={nextStepSx}
        >
          {stage.label}
        </Button>
      )}
      {unpaid && (
        <Button
          disabled={actions.busy}
          onClick={() => actions.payInStore(order)}
          sx={kitButton.outline}
        >
          Ya pagó en la tienda
        </Button>
      )}
      {order.pickupAt && !order.pickupConfirmed && (
        <Button
          disabled={actions.busy}
          onClick={() => actions.confirmPickup(order)}
          sx={kitButton.outline}
        >
          Confirmar hora de recogida
        </Button>
      )}
      {!closed && (
        <Button
          disabled={actions.busy}
          onClick={() => actions.cancel(order)}
          sx={{ ...quietButtonSx, color: 'error.main' }}
        >
          Cancelar pedido
        </Button>
      )}
    </Stack>
  );
}

interface Props {
  row: MatrixRow;
  /** Lista de la que salió este pedido (misma tienda, mismo momento). */
  fromList?: MatrixRow;
  expanded: boolean;
  onToggle: () => void;
  /** Se llama después de cada cambio, para refrescar la pantalla. */
  onChanged: () => void;
}

/** Un pedido o una lista de la persona, con lo que se puede hacer con él. */
export function RequestCard({ row, fromList, expanded, onToggle, onChanged }: Props) {
  const isList = row.kind === 'list';
  const actions = useOrderActions(row, expanded && !isList, onChanged);
  const { order } = actions;
  const status = statusMeta(row.fulfillmentStatus);

  return (
    <Box sx={{ border: '1px solid', borderColor: 'divider', borderRadius: '14px', overflow: 'hidden' }}>
      <Box
        component="button"
        type="button"
        aria-expanded={expanded}
        onClick={onToggle}
        sx={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          px: 1.5,
          py: 1.25,
          border: 0,
          font: 'inherit',
          color: 'text.primary',
          textAlign: 'left',
          cursor: 'pointer',
          bgcolor: 'transparent',
          '&:hover': { bgcolor: 'action.hover' },
          '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: -2 },
        }}
      >
        <StatusPill label={isList ? 'Lista' : 'Pedido'} />
        <Typography
          sx={{ flex: 1, minWidth: 0, fontSize: 13.5, fontWeight: 700 }}
          noWrap
        >
          {row.orderNumber}
        </Typography>
        <Typography
          sx={{ fontSize: 12, color: 'text.secondary' }}
          noWrap
        >
          {dateTimeShort(row.createdAt)}
        </Typography>
        <ExpandMoreRounded
          aria-hidden
          sx={{ fontSize: 20, transform: expanded ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }}
        />
      </Box>

      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 0.75, px: 1.5, pb: 1.25 }}>
        <StatusPill
          label={status.label}
          tone={status.tone}
        />
        {!isList && (
          <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
            {paymentLabel(row.paymentStatus)}
          </Typography>
        )}
        <Typography sx={{ ml: 'auto', fontSize: 15, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
          {centsToUsd(row.subtotalCents - row.refundTotalCents)}
        </Typography>
      </Box>

      {fromList && (
        <Typography
          sx={{
            mx: 1.5,
            mb: 1.25,
            px: 1.25,
            py: 0.75,
            borderRadius: '10px',
            bgcolor: 'action.hover',
            fontSize: 12,
            color: 'text.secondary',
          }}
        >
          Salió de la lista <b>{fromList.orderNumber}</b> · {fromList.itemCount} productos ·{' '}
          {dateTimeShort(fromList.createdAt)}
        </Typography>
      )}

      <Collapse
        in={expanded}
        unmountOnExit
      >
        {actions.busy && <LinearProgress />}
        <Box sx={{ px: 1.5, pb: 1.5 }}>
          {isList ? (
            <Typography sx={{ fontSize: 12.5, color: 'text.secondary', lineHeight: 1.5 }}>
              Tiene {row.itemCount} productos. La lista se usa en la caja de la tienda mostrando su
              código QR. Si quieres que compre en línea, escríbele por WhatsApp.
            </Typography>
          ) : actions.loading ? (
            <Skeleton
              variant="rounded"
              height={120}
            />
          ) : order ? (
            <Stack gap={1.25}>
              <OrderItems
                order={order}
                actions={actions}
              />
              <OrderSteps
                order={order}
                actions={actions}
              />
            </Stack>
          ) : (
            <Typography sx={{ fontSize: 12.5, color: 'error.main' }}>
              No se pudo abrir el pedido. Cierra esta tarjeta y vuelve a abrirla.
            </Typography>
          )}
        </Box>
      </Collapse>
    </Box>
  );
}
