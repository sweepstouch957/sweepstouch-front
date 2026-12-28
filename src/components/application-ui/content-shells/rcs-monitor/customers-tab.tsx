'use client';

import {
  EmptyBlock,
  Field,
  FieldGrid,
  panelDivider,
  StatusPill,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { AnalyticsFilters, CustomerAnalytics } from '@/services/analytics.service';
import { Avatar, Box, InputBase, Typography, type Theme } from '@mui/material';
import { useState } from 'react';
import { formatNumber } from './format';
import { clickedNotBought, searchCustomers } from './insights';
import {
  avatarSx,
  cardBodySx,
  inputSx,
  listRowSx,
  LoadingBlock,
  MonitorCard,
  PickStoreBlock,
  rowMetaSx,
  rowTitleSx,
  ShareBar,
} from './monitor-ui';
import {
  useClickedNotBought,
  useCustomerDirectory,
  useTopCustomers,
  type MonitorStore,
} from './use-analytics';

type Props = { store: MonitorStore; filters: AnalyticsFilters; dates: AnalyticsFilters };

/** Clientes: los que más puntos juntan, un buscador y a quién conviene volver a escribirle. */
export default function CustomersTab({ store, filters, dates }: Props) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'repeat(2, minmax(0, 1fr))' },
        gap: 2,
        alignItems: 'start',
      }}
    >
      <TopCustomersCard filters={filters} />
      <Box sx={{ display: 'grid', gap: 2, minWidth: 0 }}>
        <SearchCard
          store={store}
          dates={dates}
        />
        <ClickedCard
          store={store}
          dates={dates}
        />
      </Box>
    </Box>
  );
}

const customerName = (c: CustomerAnalytics) => c.customerName || c.customerPhone || 'Sin nombre';

/** Vino en los últimos 3 días. */
const cameRecently = (c: CustomerAnalytics) =>
  !!c.lastVisit && Date.now() - new Date(c.lastVisit).getTime() <= 3 * 86_400_000;

function TopCustomersCard({ filters }: { filters: AnalyticsFilters }) {
  const customers = useTopCustomers(filters);
  const rows = customers.data ?? [];
  const max = Math.max(...rows.map((c) => c.totalPoints), 1);
  const average = (total: number) => (rows.length ? total / rows.length : 0);

  return (
    <MonitorCard
      title="Clientes con más puntos"
      hint="Los 15 clientes que más puntos juntaron en el período."
    >
      {customers.isLoading ? (
        <LoadingBlock height={280} />
      ) : rows.length === 0 ? (
        <EmptyBlock
          title="Todavía no hay clientes"
          hint="Aparecen cuando alguien muestra su código en la tienda."
        />
      ) : (
        <>
          {rows.map((customer, i) => (
            <Box
              key={customer.customerId}
              sx={listRowSx}
            >
              <Avatar sx={avatarSx}>{i + 1}</Avatar>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 0.75 }}>
                  <Typography
                    noWrap
                    sx={rowTitleSx}
                  >
                    {customerName(customer)}
                  </Typography>
                  {cameRecently(customer) && (
                    <StatusPill
                      label="Vino hace poco"
                      tone="success"
                    />
                  )}
                </Box>
                <Typography sx={rowMetaSx}>
                  {[
                    customer.customerPhone && `Tel. termina en ${customer.customerPhone.slice(-4)}`,
                    `${formatNumber(customer.totalScans)} visitas`,
                    `${formatNumber(customer.storeCount)} ${
                      customer.storeCount === 1 ? 'tienda' : 'tiendas'
                    }`,
                    `${formatNumber(customer.productsPurchased)} productos`,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </Typography>
                <Box sx={{ mt: 0.75 }}>
                  <ShareBar
                    value={customer.totalPoints}
                    max={max}
                  />
                </Box>
              </Box>
              <Box sx={{ textAlign: 'right', flexShrink: 0 }}>
                <Typography
                  sx={{ fontSize: 15, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}
                >
                  {formatNumber(customer.totalPoints)}
                </Typography>
                <Typography sx={rowMetaSx}>puntos</Typography>
              </Box>
            </Box>
          ))}
          <Box sx={{ borderTop: (t: Theme) => `1px solid ${panelDivider(t)}` }}>
            <FieldGrid min={130}>
              <Field
                label="Promedio de puntos"
                value={formatNumber(Math.round(average(sum(rows, 'totalPoints'))))}
              />
              <Field
                label="Promedio de visitas"
                value={average(sum(rows, 'totalScans')).toFixed(1)}
              />
              <Field
                label="Productos comprados"
                value={formatNumber(sum(rows, 'productsPurchased'))}
              />
            </FieldGrid>
          </Box>
        </>
      )}
    </MonitorCard>
  );
}

const sum = (rows: CustomerAnalytics[], key: 'totalPoints' | 'totalScans' | 'productsPurchased') =>
  rows.reduce((total, row) => total + row[key], 0);

function SearchCard({ store, dates }: Pick<Props, 'store' | 'dates'>) {
  const [search, setSearch] = useState('');
  const customers = useCustomerDirectory(store, dates);
  const found = searchCustomers(customers.data, search);

  return (
    <MonitorCard
      title="Buscar un cliente"
      hint="Escribe el nombre o el teléfono para ver sus visitas, compras y puntos."
    >
      <Box sx={{ px: 2, pt: 1.5, pb: 1 }}>
        <InputBase
          type="search"
          fullWidth
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Nombre o teléfono…"
          inputProps={{ 'aria-label': 'Buscar cliente por nombre o teléfono' }}
          sx={inputSx}
        />
      </Box>
      {customers.isLoading ? (
        <LoadingBlock />
      ) : found.length === 0 ? (
        <EmptyBlock
          title="No se encontró a nadie"
          hint="Revisa cómo está escrito o prueba con el teléfono."
        />
      ) : (
        <Box sx={{ maxHeight: 320, overflowY: 'auto' }}>
          {found.map((customer) => (
            <Box
              key={customer.customerId}
              sx={listRowSx}
            >
              <Avatar sx={avatarSx}>{customerName(customer).charAt(0).toUpperCase()}</Avatar>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography
                  noWrap
                  sx={rowTitleSx}
                >
                  {customerName(customer)}
                </Typography>
                <Typography sx={rowMetaSx}>
                  {formatNumber(customer.totalScans)} visitas ·{' '}
                  {formatNumber(customer.confirmedPurchases)} compras ·{' '}
                  {formatNumber(customer.productsPurchased)} productos ·{' '}
                  {formatNumber(customer.storeCount)} tiendas
                </Typography>
              </Box>
              <StatusPill
                label={`${formatNumber(customer.totalPoints || 0)} puntos`}
                dot={false}
              />
            </Box>
          ))}
        </Box>
      )}
    </MonitorCard>
  );
}

function ClickedCard({ store, dates }: Pick<Props, 'store' | 'dates'>) {
  const { customers, links, loading } = useClickedNotBought(store, dates);
  const pending = clickedNotBought(links.data?.links, customers.data);

  return (
    <MonitorCard
      title="Abrieron el enlace y no compraron"
      hint="Clientes que entraron desde el mensaje pero no tienen compras. Vale la pena volver a escribirles."
    >
      {!store ? (
        <PickStoreBlock what="quién abrió su enlace" />
      ) : loading ? (
        <LoadingBlock height={120} />
      ) : pending.length === 0 ? (
        <EmptyBlock
          title="Nadie pendiente"
          hint="Los que abrieron su enlace ya compraron, o todavía no hay datos."
        />
      ) : (
        <Box sx={{ ...cardBodySx, display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
          {pending.map((customer) => (
            <StatusPill
              key={customer.id}
              label={customer.name || `Cliente ${customer.id.slice(-6)}`}
              dot={false}
            />
          ))}
        </Box>
      )}
    </MonitorCard>
  );
}
