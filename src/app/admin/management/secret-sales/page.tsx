'use client';

import { useCustomization } from '@/hooks/use-customization';
import { Container } from '@mui/material';
import React from 'react';
import SecretSales from 'src/components/application-ui/content-shells/secret-sales/secret-sales';

function Page(): React.JSX.Element {
  const customization = useCustomization();

  return (
    <Container
      maxWidth={customization.stretch ? false : 'xl'}
      sx={{ pt: { xs: 1, sm: 1.5 }, pb: { xs: 2, sm: 3 } }}
    >
      <SecretSales />
    </Container>
  );
}

export default Page;
