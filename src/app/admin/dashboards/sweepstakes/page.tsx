'use client';

import SweepstakesDashboard from '@/components/application-ui/content-shells/sweepstakes-dashboard/sweepstakes-dashboard';
import { Container } from '@mui/material';
import React from 'react';
import { useCustomization } from 'src/hooks/use-customization';

function Page(): React.JSX.Element {
  const customization = useCustomization();
  return (
    <Container
      maxWidth={customization.stretch ? false : 'xl'}
      sx={{ pt: { xs: 1, sm: 1.5 }, pb: { xs: 2, sm: 3 } }}
    >
      <SweepstakesDashboard />
    </Container>
  );
}

export default Page;
