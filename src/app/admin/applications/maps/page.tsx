'use client';

import StoresMap from '@/components/application-ui/map';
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
      <StoresMap />
    </Container>
  );
}

export default Page;
