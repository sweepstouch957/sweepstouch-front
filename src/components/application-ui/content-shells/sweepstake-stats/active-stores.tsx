'use client';

import { planLabel } from '@/components/application-ui/content-shells/optin-mms/constants';
import { useShowMore } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import { num } from '@/components/application-ui/content-shells/store-managment/panel/sweepstakes/constants';
import { Box } from '@mui/material';
import { useState } from 'react';
import { percent } from './constants';
import { DataList, MoreButton, StoreName, type Column } from './data-list';
import { FilterSelect } from './filter-bar';
import {
  ORDER_CHOICES,
  sortStores,
  sumOf,
  type StoreMetric,
  type StoreOrder,
} from './store-metrics';

/** Tiendas con participantes, ordenadas por boletos o por clientes nuevos. */
export function ActiveStores({ stores, loading }: { stores: StoreMetric[]; loading: boolean }) {
  const [order, setOrder] = useState<StoreOrder>('totalParticipations');
  const { visible, hidden, showMore } = useShowMore(sortStores(stores, order), 15);
  const total = sumOf(stores, order);

  const columns: Column<StoreMetric>[] = [
    {
      label: 'Tienda',
      render: (s) => (
        <StoreName
          name={s.storeName}
          plan={planLabel(s.storeType)}
        />
      ),
    },
    { label: 'Participantes', numeric: true, render: (s) => num(s.totalRegistrations) },
    { label: 'Clientes nuevos', numeric: true, render: (s) => num(s.newNumbers) },
    { label: 'Ya eran clientes', numeric: true, render: (s) => num(s.existingNumbers) },
    { label: 'Boletos', numeric: true, render: (s) => num(s.totalParticipations) },
    {
      label: order === 'newNumbers' ? 'Parte de los nuevos' : 'Parte de los boletos',
      numeric: true,
      render: (s) => `${percent(s[order] || 0, total)}%`,
    },
  ];

  return (
    <>
      {stores.length > 1 && (
        <Box sx={{ px: 2.25, pt: 2, pb: 1.5, display: 'flex' }}>
          <FilterSelect<StoreOrder>
            label="Ordenar por"
            value={order}
            options={ORDER_CHOICES}
            onChange={setOrder}
          />
        </Box>
      )}
      <DataList
        rows={visible}
        rowKey={(s) => String(s.storeId)}
        columns={columns}
        loading={loading}
        empty={{
          title: 'Ninguna tienda con participantes',
          hint: 'Prueba con otras fechas u otra forma de registro.',
        }}
      />
      <MoreButton
        hidden={hidden}
        onClick={showMore}
      />
    </>
  );
}
