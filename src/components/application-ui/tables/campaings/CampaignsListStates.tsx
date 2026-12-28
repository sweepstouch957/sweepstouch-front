'use client';

import { Button, Skeleton, Stack, Typography } from '@mui/material';
import { kitButton, PanelCard } from '../../content-shells/store-managment/panel-kit';

/** Primera carga del listado: todavía no hay nada que mostrar. */
export function CampaignsLoading() {
  return (
    <PanelCard
      aria-busy
      aria-label="Cargando campañas"
    >
      <Stack
        gap={1}
        sx={{ p: 2 }}
      >
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton
            key={i}
            variant="rounded"
            height={48}
          />
        ))}
      </Stack>
    </PanelCard>
  );
}

/** El listado no cargó: se dice qué pasó y se ofrece volver a intentar. */
export function CampaignsError({ onRetry }: { onRetry: () => void }) {
  return (
    <PanelCard role="alert">
      <Stack
        alignItems="center"
        textAlign="center"
        gap={0.75}
        sx={{ px: 2.25, py: 3.25 }}
      >
        <Typography sx={{ fontSize: 13, fontWeight: 700 }}>
          No se pudieron cargar las campañas
        </Typography>
        <Typography sx={{ fontSize: 12.5, color: 'text.secondary', maxWidth: 320, lineHeight: 1.5 }}>
          Puede ser la conexión. Espera un momento y vuelve a intentarlo.
        </Typography>
        <Button
          onClick={onRetry}
          sx={{ ...kitButton.outline, mt: 0.75 }}
        >
          Volver a intentar
        </Button>
      </Stack>
    </PanelCard>
  );
}
