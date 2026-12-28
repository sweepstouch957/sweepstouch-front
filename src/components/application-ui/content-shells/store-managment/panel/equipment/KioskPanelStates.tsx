'use client';

import { Box, Button, Skeleton, Stack, Typography } from '@mui/material';
import { EmptyBlock, kitButton, PanelCard, SectionHeader } from '../../panel-kit';

/** Estados de carga, error y vacío de las tablets. Presentacionales. */

export function KioskPanelSkeleton() {
  return (
    <PanelCard aria-busy="true">
      <SectionHeader
        title="Tablets de la tienda"
        hint="Buscando las tablets…"
      />
      <Stack
        gap={1}
        sx={{ px: 2.25, py: 1.75 }}
      >
        {[0, 1, 2].map((i) => (
          <Skeleton
            key={i}
            variant="rounded"
            height={32}
          />
        ))}
      </Stack>
    </PanelCard>
  );
}

export function KioskPanelError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <PanelCard role="alert">
      <SectionHeader title="Tablets de la tienda" />
      <Stack
        alignItems="center"
        textAlign="center"
        gap={0.75}
        sx={{ px: 2.25, py: 3.25 }}
      >
        <Typography sx={{ fontSize: 13, fontWeight: 700 }}>No se pudieron consultar las tablets</Typography>
        <Typography sx={{ fontSize: 12.5, color: 'text.secondary', maxWidth: 420, lineHeight: 1.5 }}>
          {message}
        </Typography>
        <Box sx={{ mt: 0.75 }}>
          <Button
            onClick={onRetry}
            sx={kitButton.outline}
          >
            Reintentar
          </Button>
        </Box>
      </Stack>
    </PanelCard>
  );
}

export function KioskPanelEmpty({ alias }: { alias?: string }) {
  return (
    <PanelCard>
      <SectionHeader title="Tablets de la tienda" />
      <EmptyBlock
        title="Esta tienda no tiene tablets ligadas"
        hint={
          alias
            ? `Ninguna tablet se llama como la tienda ni como «${alias}». Revisa el nombre alternativo de abajo.`
            : 'Si sus tablets se llaman distinto a la tienda, escribe ese nombre abajo, en «¿No aparece una tablet?».'
        }
      />
    </PanelCard>
  );
}
