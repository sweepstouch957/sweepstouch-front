'use client';

import RequestDetail from '@/components/application-ui/content-shells/campaign-requests/request-detail';
import { useCustomization } from '@/hooks/use-customization';
import { Container } from '@mui/material';
import React, { use } from 'react';

function Page({ params }: { params: Promise<{ id: string }> }): React.JSX.Element {
  const { id } = use(params);
  const customization = useCustomization();

  return (
    <Container
      maxWidth={customization.stretch ? false : 'xl'}
      sx={{ pt: { xs: 1, sm: 1.5 }, pb: { xs: 2, sm: 3 } }}
    >
      <RequestDetail id={id} />
    </Container>
  );
}

export default Page;
