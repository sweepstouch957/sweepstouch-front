'use client';

import { useCustomization } from '@/hooks/use-customization';
import { Container } from '@mui/material';
import PrizesList from 'src/components/application-ui/content-shells/prizes/prizes-list';

export default function Page() {
  const customization = useCustomization();

  return (
    <Container
      maxWidth={customization.stretch ? false : 'xl'}
      sx={{ pt: { xs: 1, sm: 1.5 }, pb: { xs: 2, sm: 3 } }}
    >
      <PrizesList />
    </Container>
  );
}
