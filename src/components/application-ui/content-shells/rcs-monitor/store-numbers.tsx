'use client';

import {
  EmptyBlock,
  Field,
  FieldGrid,
  StatusPill,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { AnalyticsFilters } from '@/services/analytics.service';
import type { Store } from '@/services/store.service';
import { alpha, Box, TextField, Typography, type Theme } from '@mui/material';
import { useState } from 'react';
import { centsToUsd, formatNumber } from './format';
import { funnelSteps, STALE_ORDER_MINUTES, staleOrders } from './insights';
import {
  cardBodySx,
  DownloadListButton,
  listRowSx,
  LoadingBlock,
  MonitorCard,
  rowMetaSx,
  rowTitleSx,
  ShareBar,
} from './monitor-ui';
import { useOrderStats, usePaidOrders, useStoreFunnel } from './use-store-monitor';

/** Ventas en línea de la tienda, el camino del mensaje al pedido y los pedidos atrasados. */
export default function StoreNumbers({ store, dates }: { store: Store; dates: AnalyticsFilters }) {
  return (
    <>
      <SalesCard store={store} />
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'repeat(2, minmax(0, 1fr))' },
          gap: 2,
          alignItems: 'start',
        }}
      >
        <FunnelCard
          store={store}
          dates={dates}
        />
        <LateOrdersCard store={store} />
      </Box>
    </>
  );
}

function SalesCard({ store }: { store: Store }) {
  const [commission, setCommission] = useState(10);
  const stats = useOrderStats(store._id);

  const kpis = stats.data?.kpis;
  const net = kpis?.netRevenueCents || 0;
  const online = stats.data?.byPaymentMethod?.online?.netCents || 0;
  const inStore = stats.data?.byPaymentMethod?.in_store?.netCents || 0;
  const fee = Math.round(net * (commission / 100));
  const share = (part: number) => `${net ? (part / net) * 100 : 0}%`;

  return (
    <MonitorCard
      title="Ventas en línea"
      hint="Pedidos pagados de esta tienda desde que empezó. La comisión es sólo un cálculo: cambia el porcentaje para probar."
      action={
        <TextField
          size="small"
          type="number"
          label="Comisión (%)"
          value={commission}
          onChange={(e) => setCommission(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
          inputProps={{ min: 0, max: 100 }}
          sx={{ width: 130, '& .MuiOutlinedInput-root': { borderRadius: '12px', fontSize: 13.5 } }}
        />
      }
    >
      {stats.isLoading ? (
        <LoadingBlock height={120} />
      ) : net === 0 && (kpis?.orders || 0) === 0 ? (
        <EmptyBlock
          title="Sin pedidos pagados"
          hint="Cuando esta tienda cobre su primer pedido en línea, aquí se ven sus ventas."
        />
      ) : (
        <>
          <FieldGrid min={150}>
            <Field
              label="Ventas netas"
              value={centsToUsd(net)}
            />
            <Field
              label={`Comisión (${commission}%)`}
              value={centsToUsd(fee)}
            />
            <Field
              label="Pedidos pagados"
              value={formatNumber(kpis?.orders)}
            />
            <Field
              label="Clientes"
              value={formatNumber(kpis?.uniqueCustomers)}
            />
          </FieldGrid>
          <Box sx={cardBodySx}>
            <Typography sx={{ ...rowMetaSx, fontWeight: 600, mb: 0.75 }}>
              Cómo pagaron: {centsToUsd(online)} en línea · {centsToUsd(inStore)} en caja
            </Typography>
            <Box
              aria-hidden
              sx={{
                display: 'flex',
                height: 10,
                borderRadius: 5,
                overflow: 'hidden',
                bgcolor: (t: Theme) => alpha(t.palette.text.primary, 0.06),
              }}
            >
              <Box sx={{ width: share(online), bgcolor: 'primary.main' }} />
              <Box
                sx={{
                  width: share(inStore),
                  bgcolor: (t: Theme) => alpha(t.palette.primary.main, 0.35),
                }}
              />
            </Box>
            <Typography sx={{ ...rowMetaSx, mt: 0.75 }}>
              Rosado fuerte: en línea. Rosado claro: en caja.
            </Typography>
          </Box>
        </>
      )}
    </MonitorCard>
  );
}

function FunnelCard({ store, dates }: { store: Store; dates: AnalyticsFilters }) {
  const funnel = useStoreFunnel(store, dates);
  const steps = funnelSteps([
    { label: 'Mensajes enviados', value: funnel.sent },
    { label: 'Mensajes entregados', value: funnel.delivered },
    { label: 'Clics en el enlace', value: funnel.clicks },
    { label: 'Listas de compra armadas', value: funnel.lists },
    { label: 'Pedidos pagados', value: funnel.paid },
  ]);
  const max = Math.max(...steps.map((step) => step.value), 1);

  return (
    <MonitorCard
      title="Del mensaje al pedido"
      hint="Cuánta gente queda en cada paso. El porcentaje compara con el paso anterior."
    >
      {funnel.loading ? (
        <LoadingBlock height={180} />
      ) : max <= 1 ? (
        <EmptyBlock
          title="Todavía no hay datos"
          hint="Aparece cuando esta tienda manda su primera campaña."
        />
      ) : (
        <Box sx={{ ...cardBodySx, display: 'grid', gap: 1.5 }}>
          {steps.map((step) => (
            <Box key={step.label}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, mb: 0.5 }}>
                <Typography sx={rowTitleSx}>{step.label}</Typography>
                <Typography sx={{ ...rowTitleSx, fontVariantNumeric: 'tabular-nums' }}>
                  {formatNumber(step.value)}
                  {step.ofPrevious != null && (
                    <Box
                      component="span"
                      sx={{ ...rowMetaSx, ml: 0.75, fontWeight: 400 }}
                    >
                      {step.ofPrevious}% del paso anterior
                    </Box>
                  )}
                </Typography>
              </Box>
              <ShareBar
                value={step.value}
                max={max}
              />
            </Box>
          ))}
        </Box>
      )}
    </MonitorCard>
  );
}

function LateOrdersCard({ store }: { store: Store }) {
  const paid = usePaidOrders(store._id);
  const late = staleOrders(paid.data);

  return (
    <MonitorCard
      title="Pedidos pagados sin preparar"
      hint={`Llevan más de ${STALE_ORDER_MINUTES} minutos pagados y la tienda todavía no los empieza. Se revisa solo cada minuto.`}
      action={
        <DownloadListButton
          filename={`alertas_${store.name}`}
          rows={late.map(({ order, minutes, paid: amount }) => ({
            pedido: order.orderNumber,
            cliente: order.customerName || order.customerPhone || '—',
            pagado: centsToUsd(amount),
            'min sin preparar': minutes,
          }))}
        />
      }
    >
      {paid.isLoading ? (
        <LoadingBlock height={120} />
      ) : late.length === 0 ? (
        <EmptyBlock
          title="Todo al día"
          hint={`Ningún pedido pagado lleva más de ${STALE_ORDER_MINUTES} minutos esperando.`}
        />
      ) : (
        late.map(({ order, minutes, paid: amount }) => (
          <Box
            key={order._id}
            sx={listRowSx}
          >
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography
                noWrap
                sx={rowTitleSx}
              >
                Pedido {order.orderNumber}
              </Typography>
              <Typography
                noWrap
                sx={rowMetaSx}
              >
                {[order.customerName || order.customerPhone, centsToUsd(amount)]
                  .filter(Boolean)
                  .join(' · ')}
              </Typography>
            </Box>
            <StatusPill
              label={`Espera ${formatNumber(minutes)} min`}
              tone={minutes > 30 ? 'error' : 'warning'}
            />
          </Box>
        ))
      )}
    </MonitorCard>
  );
}
