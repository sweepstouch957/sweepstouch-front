'use client';

import SupportOrderFeed from '@/components/admin/support/SupportOrderFeed';
import { StatusPill } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { Box, Typography } from '@mui/material';
import { ErrorBlock, listRowSx, LoadingBlock, MonitorCard, rowTitleSx } from './monitor-ui';
import { useServicesHealth, type ServiceStatus } from './use-store-monitor';

const STATUS: Record<
  ServiceStatus['status'],
  { label: string; tone: 'success' | 'warning' | 'error' }
> = {
  ok: { label: 'Funciona bien', tone: 'success' },
  slow: { label: 'Responde lento', tone: 'warning' },
  down: { label: 'No responde', tone: 'error' },
};

/** En vivo: los pedidos de todas las tiendas apenas cambian y el estado del sistema. */
export default function LiveTab() {
  return (
    <>
      <MonitorCard
        title="Pedidos en vivo"
        hint="Cada cambio de un pedido, de cualquier tienda, aparece aquí al instante. Los pagados en línea van resaltados."
      >
        <Box sx={{ p: 1.5 }}>
          <SupportOrderFeed />
        </Box>
      </MonitorCard>
      <SystemCard />
    </>
  );
}

function SystemCard() {
  const health = useServicesHealth();

  return (
    <MonitorCard
      title="Estado del sistema"
      hint="Las tres partes de las que depende esta pantalla. Se revisan solas cada 30 segundos."
    >
      {health.isLoading ? (
        <LoadingBlock height={120} />
      ) : !health.data ? (
        <ErrorBlock />
      ) : (
        health.data.map((service) => (
          <Box
            key={service.name}
            sx={listRowSx}
          >
            <Typography sx={{ ...rowTitleSx, flex: 1, minWidth: 0 }}>{service.name}</Typography>
            <StatusPill
              label={
                service.status === 'down'
                  ? STATUS.down.label
                  : `${STATUS[service.status].label} · ${service.ms} ms`
              }
              tone={STATUS[service.status].tone}
            />
          </Box>
        ))
      )}
    </MonitorCard>
  );
}
