'use client';

import { useCustomization } from '@/hooks/use-customization';
import { routes } from '@/router/routes';
import { Button, Container, Stack } from '@mui/material';
import NextLink from 'next/link';
import { kitButton, PageHeader } from '../store-managment/panel-kit';
import SweepstakeForm from './form/sweepstake-form';
import { useCreateSweepstake } from './use-create-sweepstake';

/** Pantalla Nuevo sorteo. */
export default function CreateSweepstake() {
  const customization = useCustomization();
  const create = useCreateSweepstake();

  return (
    <Container
      maxWidth={customization.stretch ? false : 'xl'}
      sx={{ pt: { xs: 1, sm: 1.5 }, pb: { xs: 2, sm: 3 } }}
    >
      <Stack gap={2}>
        <PageHeader
          eyebrow="Sorteos"
          title="Nuevo sorteo"
          description="Cuatro pasos cortos. Puedes volver atrás cuando quieras; nada se crea hasta el final."
          actions={
            <Button
              component={NextLink}
              href={routes.admin.management.sweepstakes.listing}
              sx={kitButton.outline}
            >
              Cancelar
            </Button>
          }
        />
        <SweepstakeForm
          mode="create"
          onSubmit={create.mutateAsync}
        />
      </Stack>
    </Container>
  );
}
