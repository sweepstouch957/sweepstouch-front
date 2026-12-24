'use client';

import { Container } from '@mui/material';
import OptinMms from 'src/components/application-ui/content-shells/optin-mms/optin-mms';
import { useCustomization } from 'src/hooks/use-customization';

const OptinMmsPage = () => {
  const customization = useCustomization();

  return (
    <Container
      maxWidth={customization.stretch ? false : 'xl'}
      sx={{ pt: { xs: 1, sm: 1.5 }, pb: { xs: 2, sm: 3 } }}
    >
      <OptinMms />
    </Container>
  );
};

export default OptinMmsPage;
