'use client';

import { PromoDashboard } from '@/components/application-ui/tables/promos/panel';
import { useCustomization } from '@/hooks/use-customization';
import { Container } from '@mui/material';
import React from 'react';

function Page(): React.JSX.Element {
  const customization = useCustomization();

  return (
    <Container
      maxWidth={customization.stretch ? false : 'xl'}
      sx={{ pt: { xs: 1, sm: 1.5 }, pb: { xs: 2, sm: 3 } }}
    >
      <PromoDashboard />
    </Container>
  );
}

export default Page;
