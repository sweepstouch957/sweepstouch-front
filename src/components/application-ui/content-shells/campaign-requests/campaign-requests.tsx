'use client';

import {
  PageHeader,
  PanelCard,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { routes } from '@/router/routes';
import type { Store } from '@/services/store.service';
import { Stack } from '@mui/material';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { emptyMessage, listParams, PAGE_SIZE, type StatusFilter } from './constants';
import RequestFilters from './request-filters';
import RequestStats from './request-stats';
import RequestsList from './requests-list';
import { useRequests, useRequestStats, useStoreOptions } from './use-campaign-requests';

/**
 * Pantalla Solicitudes: las campañas que las tiendas piden por WhatsApp, con cuántas
 * hay en cada tramo, el filtro por tienda y estado, y la lista. Es el único archivo
 * de la lista que conoce las consultas; el resto recibe datos y avisa por props.
 */
export default function CampaignRequests() {
  const router = useRouter();

  // El servidor cuenta las páginas desde 0.
  const [page, setPage] = useState(0);
  const [status, setStatus] = useState<StatusFilter>('all');
  const [store, setStore] = useState<Store | null>(null);
  const [storeSearch, setStoreSearch] = useState('');

  const stats = useRequestStats();
  const stores = useStoreOptions(storeSearch);
  const list = useRequests(listParams({ page, status, storeId: store?._id }));

  const totalPages = Math.max(1, Math.ceil((list.data?.total ?? 0) / PAGE_SIZE));
  // Si la lista se acortó y esta página ya no existe, se retrocede en vez de mostrarla vacía.
  if (list.data && !list.isPlaceholderData && page > totalPages - 1) setPage(totalPages - 1);

  return (
    <Stack gap={2}>
      <PageHeader
        eyebrow="Campañas"
        title="Solicitudes"
        description="Campañas que las tiendas piden por WhatsApp. Aquí se les prepara el diseño, se les envía y se espera a que lo aprueben."
      />

      <RequestStats stats={stats.data} />

      <PanelCard aria-label="Lista de solicitudes">
        <RequestFilters
          status={status}
          store={store}
          storeSearch={storeSearch}
          storeOptions={stores.data ?? []}
          searchingStores={stores.isFetching}
          onStatusChange={(next) => {
            setStatus(next);
            setPage(0);
          }}
          onStoreChange={(next) => {
            setStore(next);
            setPage(0);
          }}
          onStoreSearchChange={setStoreSearch}
          onClear={() => {
            setStatus('all');
            setStore(null);
            setStoreSearch('');
            setPage(0);
          }}
        />
        <RequestsList
          requests={list.data?.data ?? []}
          loading={list.isPending}
          isError={list.isError}
          empty={emptyMessage(status !== 'all' || Boolean(store))}
          page={page}
          totalPages={totalPages}
          total={list.data?.total ?? 0}
          onRetry={() => void list.refetch()}
          onPageChange={setPage}
          onOpen={(request) =>
            router.push(routes.admin.management['campaign-requests'].detail(request._id))
          }
        />
      </PanelCard>
    </Stack>
  );
}
