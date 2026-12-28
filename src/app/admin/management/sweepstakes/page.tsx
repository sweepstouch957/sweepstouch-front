import SweepstakesPage from '@/components/application-ui/content-shells/sweepstakes/sweepstakes-page';
import { Suspense } from 'react';

export default function Page() {
  // useSearchParams exige un límite de Suspense en el app router.
  return (
    <Suspense fallback={null}>
      <SweepstakesPage />
    </Suspense>
  );
}
