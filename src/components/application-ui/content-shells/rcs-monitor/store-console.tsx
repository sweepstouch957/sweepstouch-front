'use client';

import {
  kitButton,
  StatusPill,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { useConfirm } from '@/components/base/confirm';
import type { Store } from '@/services/store.service';
import { Box, Button, Typography } from '@mui/material';
import { useState } from 'react';
import { cardBodySx, MonitorCard, rowMetaSx } from './monitor-ui';
import { ownerPanelUrl, useNotifyOwner } from './use-store-monitor';

/** El panel que ve el dueño de la tienda, en vivo, y el aviso por WhatsApp. */
export default function StoreConsole({ store }: { store: Store }) {
  const confirm = useConfirm();
  const notify = useNotifyOwner(store);
  // Cambiar la llave vuelve a cargar el panel sin recargar toda la página.
  const [reloads, setReloads] = useState(0);
  const panelUrl = ownerPanelUrl(store);

  const askNotify = async () => {
    const ok = await confirm({
      title: '¿Avisar al dueño por WhatsApp?',
      description:
        'Le llega un mensaje diciendo que tiene pedidos en línea por revisar, con el enlace a su panel.',
      details: [
        ['Tienda', store.name],
        ['Teléfono', store.phoneNumber],
      ],
      confirmLabel: 'Sí, avisar',
      cancelLabel: 'No, cancelar',
    });
    if (ok) notify.mutate();
  };

  return (
    <MonitorCard
      title={`Panel de ${store.name}`}
      badge={
        <StatusPill
          label="En vivo"
          tone="success"
        />
      }
      hint="Es la misma pantalla de pedidos que ve el dueño en su tienda."
      action={
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          {store.phoneNumber && (
            <Button
              disabled={notify.isPending}
              onClick={askNotify}
              sx={kitButton.outline}
            >
              {notify.isPending ? 'Enviando…' : 'Avisar al dueño por WhatsApp'}
            </Button>
          )}
          <Button
            onClick={() => setReloads((n) => n + 1)}
            sx={kitButton.outline}
          >
            Recargar
          </Button>
          <Button
            href={panelUrl}
            target="_blank"
            rel="noopener"
            sx={kitButton.outline}
          >
            Abrir en otra pestaña
          </Button>
        </Box>
      }
    >
      {!store.accessCode && (
        <Typography sx={{ ...cardBodySx, ...rowMetaSx, pb: 0 }}>
          Esta tienda no tiene código de acceso, así que aquí aparece la pantalla para iniciar
          sesión. Agrégale el código en su ficha para entrar directo a sus pedidos.
        </Typography>
      )}
      <Box
        key={reloads}
        component="iframe"
        src={panelUrl}
        title={`Panel de ${store.name}`}
        sx={{
          display: 'block',
          width: '100%',
          height: { xs: '70vh', md: '78vh' },
          border: 0,
          bgcolor: 'background.default',
        }}
      />
    </MonitorCard>
  );
}
