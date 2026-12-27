'use client';

import EventStores from '@/components/application-ui/content-shells/event-stores/event-stores';
import { useCustomization } from '@/hooks/use-customization';
import { routes } from '@/router/routes';
import { Button, Container, Stack } from '@mui/material';
import NextLink from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { kitButton, PageHeader, Segmented } from '../store-managment/panel-kit';
import SweepstakesList from './list/sweepstakes-list';

const VIEWS = [
  { value: 'sorteos', label: 'Sorteos de tiendas' },
  { value: 'eventos', label: 'Eventos' },
] as const;
type View = (typeof VIEWS)[number]['value'];

/**
 * Sorteos y eventos en una pantalla: un evento es un sorteo con su propia tienda. La
 * vista queda en la dirección (?vista=eventos) para poder compartir el link.
 */
export default function SweepstakesPage() {
  const customization = useCustomization();
  const { replace } = useRouter();
  const view: View = useSearchParams().get('vista') === 'eventos' ? 'eventos' : 'sorteos';

  return (
    <Container
      maxWidth={customization.stretch ? false : 'xl'}
      sx={{ pt: { xs: 1, sm: 1.5 }, pb: { xs: 2, sm: 3 } }}
    >
      <Stack gap={2}>
        <PageHeader
          eyebrow="Sorteos"
          title="Sorteos y eventos"
          description="Crea sorteos, mira cómo van y prepara lo que cada uno necesita."
          actions={
            <Button
              component={NextLink}
              href={routes.admin.management.sweepstakes.create}
              sx={kitButton.primary}
            >
              Nuevo sorteo
            </Button>
          }
        />
        <div>
          <Segmented
            ariaLabel="Qué ver"
            value={view}
            onChange={(v) => replace(v === 'eventos' ? '?vista=eventos' : '?', { scroll: false })}
            options={VIEWS}
          />
        </div>
        {view === 'eventos' ? <EventStores /> : <SweepstakesList />}
      </Stack>
    </Container>
  );
}
