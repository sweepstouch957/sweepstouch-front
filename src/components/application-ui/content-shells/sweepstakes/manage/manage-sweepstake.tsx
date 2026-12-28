'use client';

import {
  EmptyBlock,
  kitButton,
  PageHeader,
  PanelCard,
  Segmented,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import SweepstakeForm from '@/components/application-ui/content-shells/sweepstakes/form/sweepstake-form';
import { toFormValues } from '@/components/application-ui/content-shells/sweepstakes/form/form-model';
import { routes } from '@/router/routes';
import { Box, Button, Link, Skeleton, Stack } from '@mui/material';
import NextLink from 'next/link';
import { useMemo } from 'react';
import ConfirmationMessageTab from './confirmation-message-tab';
import { MANAGE_TABS, summaryLine } from './manage-model';
import StepsProgress from './steps-progress';
import StepsTab from './steps-tab';
import { useManageSweepstake } from './use-manage-sweepstake';
import { useManageTab } from './use-manage-tab';

const sweepstakeRoutes = routes.admin.management.sweepstakes;

/** Un sorteo ya creado: sus datos, los pasos para ponerlo en marcha y el mensaje de confirmación. */
export default function ManageSweepstake({ id }: { id: string }) {
  const [tab, setTab] = useManageTab();
  const { sweepstake, progress, saveData, saveStep, saveMessage } = useManageSweepstake(id);
  const data = sweepstake.data;
  const initialValues = useMemo(() => (data ? toFormValues(data) : undefined), [data]);

  return (
    <Stack gap={2}>
      <Box>
        <Link
          component={NextLink}
          href={sweepstakeRoutes.listing}
          underline="hover"
          sx={{ display: 'inline-block', mb: 0.5, py: 0.5, fontSize: 13, fontWeight: 600, color: 'text.secondary' }}
        >
          ‹ Sorteos
        </Link>
        <PageHeader
          eyebrow="Sorteos"
          title={data?.name || 'Sorteo'}
          description={data && summaryLine(data)}
          actions={
            <Button
              component={NextLink}
              href={sweepstakeRoutes.stats(id)}
              sx={kitButton.outline}
            >
              Ver resultados
            </Button>
          }
        />
      </Box>

      {sweepstake.isPending && (
        <Skeleton
          variant="rounded"
          height={360}
          aria-label="Cargando el sorteo"
          sx={{ borderRadius: '18px' }}
        />
      )}

      {sweepstake.isError && !data && (
        <PanelCard>
          <EmptyBlock
            title="No se pudo abrir el sorteo"
            hint="Revisa tu conexión y vuelve a intentarlo."
          />
          <Box sx={{ pb: 3, textAlign: 'center' }}>
            <Button
              onClick={() => sweepstake.refetch()}
              sx={kitButton.outline}
            >
              Intentar de nuevo
            </Button>
          </Box>
        </PanelCard>
      )}

      {data && (
        <>
          {progress.data && (
            <StepsProgress
              completed={progress.data.completed}
              total={progress.data.totalSteps}
              createdAt={data.createdAt}
            />
          )}

          <Box>
            <Segmented
              ariaLabel="Qué quieres ver del sorteo"
              value={tab}
              onChange={setTab}
              options={MANAGE_TABS}
            />
          </Box>

          {/* Se ocultan sin desmontarse: cambiar de pestaña no borra lo que se está escribiendo. */}
          <Box hidden={tab !== 'datos'}>
            <SweepstakeForm
              mode="edit"
              initialValues={initialValues}
              onSubmit={async (values) => {
                await saveData.mutateAsync(values);
              }}
            />
          </Box>
          <Box hidden={tab !== 'pasos'}>
            <StepsTab
              sweepstake={data}
              saving={saveStep.isPending}
              onSaveStep={(step, body) => saveStep.mutate({ step, body })}
            />
          </Box>
          <Box hidden={tab !== 'mensaje'}>
            <ConfirmationMessageTab
              saved={data.confirmationRcs}
              sweepstakeName={data.name}
              saving={saveMessage.isPending}
              onSave={(message) => saveMessage.mutate(message)}
            />
          </Box>
        </>
      )}
    </Stack>
  );
}
