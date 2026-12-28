'use client';

import { planLabel } from '@/components/application-ui/content-shells/optin-mms/constants';
import { num } from '@/components/application-ui/content-shells/store-managment/panel/sweepstakes/constants';
import { sweepstakesClient } from '@/services/sweepstakes.service';
import { Box } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { DataList, LoadError, StoreName, type Column } from './data-list';
import { FilterSelect } from './filter-bar';
import { ListPages } from './list-pages';

type EnrolledStore = {
  storeId: string;
  storeName?: string;
  storeType?: string;
  storeCustomerCount?: number;
  totalParticipations?: number;
  newNumbers?: number;
};

const COLUMNS: Column<EnrolledStore>[] = [
  {
    label: 'Tienda',
    render: (s) => (
      <StoreName
        name={s.storeName}
        plan={planLabel(s.storeType)}
      />
    ),
  },
  { label: 'Participantes', numeric: true, render: (s) => num(s.totalParticipations) },
  { label: 'Clientes nuevos', numeric: true, render: (s) => num(s.newNumbers) },
  { label: 'Clientes de la tienda', numeric: true, render: (s) => num(s.storeCustomerCount) },
];

const ORDERS = [
  { value: 'desc', label: 'Más participantes primero' },
  { value: 'asc', label: 'Menos participantes primero' },
] as const;

/** Todas las tiendas inscritas en el sorteo, página por página desde el servidor. */
export function EnrolledStores({ sweepstakeId }: { sweepstakeId: string }) {
  const [page, setPage] = useState(0);
  const [limit, setLimit] = useState(10);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['store-sweepstakes', sweepstakeId, page, limit, sortOrder],
    queryFn: () =>
      sweepstakesClient.getStoresBySweepstkesFiltered(sweepstakeId, {
        page: page + 1,
        limit,
        sortBy: 'participants',
        sortOrder,
      }),
    staleTime: 1000 * 60 * 5,
    enabled: !!sweepstakeId,
  });

  if (isError && !data) {
    return (
      <Box sx={{ p: 2 }}>
        <LoadError
          what="las tiendas"
          onRetry={refetch}
        />
      </Box>
    );
  }

  return (
    <>
      <Box sx={{ px: 2.25, pt: 2, pb: 1.5, display: 'flex' }}>
        <FilterSelect
          label="Ordenar por"
          value={sortOrder}
          options={ORDERS}
          onChange={(next) => {
            setSortOrder(next);
            setPage(0);
          }}
        />
      </Box>
      <DataList<EnrolledStore>
        rows={data?.data ?? []}
        rowKey={(s) => String(s.storeId)}
        columns={COLUMNS}
        loading={isLoading}
        empty={{
          title: 'Este sorteo no tiene tiendas',
          hint: 'Toca «Editar sorteo» para agregar las tiendas que participan.',
        }}
      />
      <ListPages
        count={data?.total ?? 0}
        page={page}
        limit={limit}
        sizes={[5, 10, 25]}
        onPage={setPage}
        onLimit={setLimit}
      />
    </>
  );
}
