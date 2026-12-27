'use client';

import { useSweepstake } from '@/hooks/fetching/sweepstakes/useSweepstakesById';
import { useCustomization } from '@/hooks/use-customization';
import { routes } from '@/router/routes';
import { sweepstakesClient } from '@/services/sweepstakes.service';
import { Button, Container, Skeleton, Stack } from '@mui/material';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import NextLink from 'next/link';
import { useMemo } from 'react';
import toast from 'react-hot-toast';
import { EmptyBlock, kitButton, PageHeader, PanelCard } from '../store-managment/panel-kit';
import { toFormValues, type SweepstakePayload } from './form/form-model';
import SweepstakeForm from './form/sweepstake-form';

function useUpdateSweepstake(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    // El servidor llama `prize` a lo que el formulario llama `prizeIds`.
    mutationFn: (values: SweepstakePayload) =>
      sweepstakesClient.updateSweepstake(id, { ...values, prize: values.prizeIds }),
    onSuccess: () => {
      // El último es la tarjeta del panel de tienda, que muestra este mismo sorteo.
      for (const queryKey of [
        ['sweepstake', id],
        ['sweepstakes'],
        ['paginated-sweepstakes'],
        ['active-sweepstake'],
      ])
        void queryClient.invalidateQueries({ queryKey });
      toast.success('Cambios guardados');
    },
    onError: () => toast.error('No se pudieron guardar los cambios. Inténtalo otra vez.'),
  });
}

/** Pantalla Editar sorteo: el mismo formulario de crear, con los datos puestos. */
export default function EditSweepstake({ id }: { id: string }) {
  const customization = useCustomization();
  const { data: sweepstake, isError, refetch } = useSweepstake(id);
  const update = useUpdateSweepstake(id);
  const initialValues = useMemo(() => sweepstake && toFormValues(sweepstake), [sweepstake]);

  return (
    <Container
      maxWidth={customization.stretch ? false : 'xl'}
      sx={{ pt: { xs: 1, sm: 1.5 }, pb: { xs: 2, sm: 3 } }}
    >
      <Stack gap={2}>
        <PageHeader
          eyebrow="Sorteos"
          title={sweepstake?.name || 'Editar sorteo'}
          description="Lo que cambies se aplica en todas las tiendas que tengan este sorteo."
          actions={
            <Button
              component={NextLink}
              href={routes.admin.management.sweepstakes.listing}
              sx={kitButton.outline}
            >
              ‹ Sorteos
            </Button>
          }
        />
        {isError && (
          <PanelCard role="alert">
            <EmptyBlock
              title="No se pudo cargar el sorteo"
              hint="Puede ser la conexión."
            />
            <Stack
              alignItems="center"
              sx={{ pb: 3 }}
            >
              <Button
                onClick={() => void refetch()}
                sx={kitButton.outline}
              >
                Volver a intentar
              </Button>
            </Stack>
          </PanelCard>
        )}
        {/* El formulario se monta ya con los datos: vacío, se podría guardar un sorteo en blanco. */}
        {initialValues ? (
          <SweepstakeForm
            mode="edit"
            initialValues={initialValues}
            onSubmit={update.mutateAsync}
          />
        ) : (
          !isError && (
            <Skeleton
              variant="rounded"
              height={420}
              aria-label="Cargando el sorteo"
            />
          )
        )}
      </Stack>
    </Container>
  );
}
