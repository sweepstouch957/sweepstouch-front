'use client';

import { Box, Button, Stack, Typography } from '@mui/material';
import { kitButton, PanelCard } from '../../panel-kit';
import ActiveSweepstakeCard from './ActiveSweepstakeCard';
import StoreAudienceOverview from './StoreAudienceOverview';
import StoreSweepstakeStats from './StoreSweepstakeStats';

interface Props {
  storeId: string;
  onGoToSection: (id: string) => void;
}

/** La confirmación y la pausa se mudaron: el que las busca aquí sabe a dónde ir. */
function MovedToOptinNote({ onGo }: { onGo: () => void }) {
  return (
    <PanelCard
      component="aside"
      sx={{ px: 2.25, py: 1.75, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5 }}
    >
      <Typography sx={{ flex: '1 1 280px', minWidth: 0, fontSize: 13.5, color: 'text.secondary' }}>
        <Box
          component="span"
          sx={{ fontWeight: 700, color: 'text.primary' }}
        >
          El mensaje de confirmación y la pausa a nuevos registros
        </Box>{' '}
        ahora se ajustan en Captación.
      </Typography>
      <Button
        onClick={onGo}
        sx={kitButton.outline}
      >
        Ir a Captación
      </Button>
    </PanelCard>
  );
}

/**
 * Sección Sorteos del panel de tienda (diseño Store Info 3.0): el sorteo que
 * corre en la tienda y cuánta gente se está registrando.
 */
export default function StoreSweepstakesPanel({ storeId, onGoToSection }: Props) {
  return (
    <Stack gap={2}>
      <ActiveSweepstakeCard storeId={storeId} />
      <StoreSweepstakeStats storeId={storeId} />
      <StoreAudienceOverview storeId={storeId} />
      <MovedToOptinNote onGo={() => onGoToSection('opt-in')} />
    </Stack>
  );
}
