'use client';

import { Container } from '@mui/material';
import CampaignsGrid from 'src/components/application-ui/tables/campaings/campaings';
import { useCustomization } from 'src/hooks/use-customization';

/** Listado general de campañas (todas las tiendas). */
export default function CampaignsPage() {
  const customization = useCustomization();

  return (
    <Container
      maxWidth={customization.stretch ? false : 'xl'}
      sx={{ pt: { xs: 1, sm: 1.5 }, pb: { xs: 2, sm: 3 } }}
    >
      <CampaignsGrid />
    </Container>
  );
}
