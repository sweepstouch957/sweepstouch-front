'use client';

import { Container } from '@mui/material';
import React from 'react';
import Recapture from 'src/components/application-ui/content-shells/recapture/recapture';
import {
  EmptyBlock,
  PanelCard,
} from 'src/components/application-ui/content-shells/store-managment/panel-kit';
import { useAuth } from 'src/hooks/use-auth';
import { useCustomization } from 'src/hooks/use-customization';

function Page(): React.JSX.Element {
  const { user } = useAuth();
  const customization = useCustomization();
  return (
    <Container
      maxWidth={customization.stretch ? false : 'xl'}
      sx={{ pt: { xs: 1, sm: 1.5 }, pb: { xs: 2, sm: 3 } }}
    >
      {/* Agenda campañas masivas a números de otras tiendas: sólo admin. */}
      {user?.role === 'admin' ? (
        <Recapture />
      ) : (
        <PanelCard>
          <EmptyBlock
            title="No tienes acceso a esta página"
            hint="Sólo la pueden abrir los administradores."
          />
        </PanelCard>
      )}
    </Container>
  );
}

export default Page;
