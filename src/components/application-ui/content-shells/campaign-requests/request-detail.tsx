'use client';

import { formatDate } from '@/components/application-ui/content-shells/store-managment/panel/billing/utils/billingFormatters';
import {
  EmptyBlock,
  kitButton,
  PageHeader,
  PanelCard,
  Segmented,
  StatusPill,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { routes } from '@/router/routes';
import { Box, Button, Skeleton, Stack } from '@mui/material';
import NextLink from 'next/link';
import { useState } from 'react';
import { requestTitle, statusMeta, storeLabel } from './constants';
import DesignIdeasDialog from './design-ideas-dialog';
import EditRequestDialog from './edit-request-dialog';
import RequestDesignsTab from './request-designs-tab';
import RequestOrderTab from './request-order-tab';
import RequestProgress from './request-progress';
import SendDesignDialog from './send-design-dialog';
import {
  useCampaignRequest,
  useDesignIdeas,
  useSendProposal,
  useUpdateRequest,
} from './use-campaign-requests';

type DetailTab = 'order' | 'designs';
type OpenDialog = 'send' | 'ideas' | 'edit' | null;

function BackLink() {
  return (
    <Button
      component={NextLink}
      href={routes.admin.management['campaign-requests'].listing}
      sx={kitButton.outline}
    >
      Volver a solicitudes
    </Button>
  );
}

/**
 * Una solicitud de campaña: en qué paso va y qué falta, el pedido de la tienda y los
 * diseños que se le han enviado. Es el único archivo del detalle que conoce las
 * consultas; las pestañas y los diálogos reciben datos y avisan por props.
 */
export default function RequestDetail({ id }: { id: string }) {
  const [tab, setTab] = useState<DetailTab>('order');
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const closeDialog = () => setDialog(null);

  const { data: request, isPending } = useCampaignRequest(id);
  const ideas = useDesignIdeas(id);
  const sendProposal = useSendProposal(id);
  const updateRequest = useUpdateRequest(id);

  if (isPending) {
    return (
      <Stack
        gap={2}
        aria-busy
        aria-label="Cargando la solicitud"
      >
        <Skeleton
          variant="rounded"
          height={64}
        />
        <Skeleton
          variant="rounded"
          height={150}
        />
        <Skeleton
          variant="rounded"
          height={260}
        />
      </Stack>
    );
  }

  if (!request) {
    return (
      <Stack gap={2}>
        <PageHeader
          eyebrow="Campañas"
          title="Solicitud"
          actions={<BackLink />}
        />
        <PanelCard>
          <EmptyBlock
            title="No encontramos esta solicitud"
            hint="Puede que se haya borrado o que el enlace esté incompleto. Vuelve a la lista y ábrela desde ahí."
          />
        </PanelCard>
      </Stack>
    );
  }

  const status = statusMeta(request.status);

  return (
    <Stack gap={2}>
      <PageHeader
        eyebrow="Campañas · Solicitudes"
        title={requestTitle(request)}
        description={`${storeLabel(request)} · Pedida el ${formatDate(request.createdAt)} · Solicitud ${id.slice(-8).toUpperCase()}`}
        actions={
          <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.25 }}>
            <StatusPill
              label={status.label}
              tone={status.tone}
            />
            <BackLink />
          </Box>
        }
      />

      <RequestProgress
        request={request}
        onSendDesign={() => setDialog('send')}
        onAskIdeas={() => {
          setDialog('ideas');
          // Cada toque le pide ideas nuevas a la IA: la consulta no sale sola.
          void ideas.refetch();
        }}
      />

      <Box>
        <Segmented
          ariaLabel="Partes de la solicitud"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'order', label: 'El pedido' },
            { value: 'designs', label: `Diseños (${request.proposals?.length ?? 0})` },
          ]}
        />
      </Box>

      {tab === 'order' ? (
        <RequestOrderTab
          request={request}
          onEdit={() => setDialog('edit')}
        />
      ) : (
        <RequestDesignsTab request={request} />
      )}

      {/* Los diálogos se montan sólo abiertos: al cerrar no queda nada escrito. */}
      {dialog === 'send' && (
        <SendDesignDialog
          storeName={storeLabel(request)}
          sending={sendProposal.isPending}
          onSubmit={(imageUrl) => sendProposal.mutate(imageUrl, { onSuccess: closeDialog })}
          onClose={closeDialog}
        />
      )}
      {dialog === 'ideas' && (
        <DesignIdeasDialog
          ideas={ideas.data}
          loading={ideas.isFetching}
          failed={ideas.isError}
          onClose={closeDialog}
        />
      )}
      {dialog === 'edit' && (
        <EditRequestDialog
          request={request}
          saving={updateRequest.isPending}
          onSubmit={(values) => updateRequest.mutate(values, { onSuccess: closeDialog })}
          onClose={closeDialog}
        />
      )}
    </Stack>
  );
}
