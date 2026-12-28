'use client';

import { useCustomization } from '@/hooks/use-customization';
import { Container } from '@mui/material';
import PrizeCreate from 'src/components/application-ui/content-shells/prizes/prize-create';

export default function Page() {
  const customization = useCustomization();

  return (
    <Container
      maxWidth={customization.stretch ? false : 'xl'}
      sx={{ pt: { xs: 1, sm: 1.5 }, pb: { xs: 2, sm: 3 } }}
    >
      <PrizeCreate />
    </Container>
  );
}
