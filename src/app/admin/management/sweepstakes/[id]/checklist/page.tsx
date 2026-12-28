'use client';

import { Container } from '@mui/material';
import { useParams } from 'next/navigation';
import ManageSweepstake from 'src/components/application-ui/content-shells/sweepstakes/manage/manage-sweepstake';
import { useCustomization } from 'src/hooks/use-customization';

function Page(): React.JSX.Element {
  const customization = useCustomization();
  const { id } = useParams<{ id: string }>();

  return (
    <Container
      maxWidth={customization.stretch ? false : 'xl'}
      sx={{ pt: { xs: 1, sm: 1.5 }, pb: { xs: 2, sm: 3 } }}
    >
      <ManageSweepstake id={id} />
    </Container>
  );
}

export default Page;
