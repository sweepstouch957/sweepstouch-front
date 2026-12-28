'use client';

import SweepstakeStats from '@/components/application-ui/content-shells/sweepstake-stats/sweepstake-stats';
import { Container } from '@mui/material';
import { useParams } from 'next/navigation';
import React from 'react';
import { useCustomization } from 'src/hooks/use-customization';

function Page(): React.JSX.Element {
  const customization = useCustomization();
  const { id } = useParams<{ id: string }>();
  return (
    <Container
      maxWidth={customization.stretch ? false : 'xl'}
      sx={{ pt: { xs: 1, sm: 1.5 }, pb: { xs: 2, sm: 3 } }}
    >
      <SweepstakeStats sweepstakeId={id} />
    </Container>
  );
}

export default Page;
