'use client';

import { formatPhone, type CustomerRow } from '@/components/application-ui/tables/customers/results';
import { useToggleCustomerActive } from '@/components/application-ui/tables/customers/use-customers-directory';
import { useConfirm } from '@/components/base/confirm';
import { useDebouncedValue } from '@/hooks/useDebounceValue';
import { Stack } from '@mui/material';
import { useState } from 'react';
import DirectoryFilters from './directory-filters';
import DirectoryTable from './directory-table';
import { useStoreCustomers, type CampaignFilter } from './use-store-customers';

/** Qué decir cuando la tabla queda vacía: no es lo mismo no encontrar que no tener. */
export function emptyMessage(search: string, filter: CampaignFilter): { title: string; hint: string } {
  if (search)
    return {
      title: 'Nadie coincide con esa búsqueda',
      hint: 'Prueba con menos letras o sólo los últimos 4 dígitos.',
    };
  if (filter !== 'all')
    return {
      title: 'No hay nadie en este grupo',
      hint: 'Toca «Todos» para ver la base completa.',
    };
  return {
    title: 'Todavía no hay clientes',
    hint: 'Usa «Importar clientes» para subir la primera lista.',
  };
}

/** Pestaña Directorio: los números de la base, el buscador y la tabla con su interruptor. */
export default function CustomersDirectory({ storeId }: { storeId: string }) {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<CampaignFilter>('all');
  // El backend busca con $regex: sin la espera se dispara una consulta por tecla.
  const debouncedSearch = useDebouncedValue(search.trim(), 350);

  const confirm = useConfirm();
  const list = useStoreCustomers(storeId, { page, limit, search: debouncedSearch, filter });
  const toggleActive = useToggleCustomerActive(storeId);

  // `active` es del número, no de la tienda: se avisa antes de tocarlo. Si falla (p. ej. el
  // número se dio de baja con STOP) el diálogo queda abierto con el motivo.
  const handleToggle = (customer: CustomerRow, next: boolean) => {
    const phoneNumber = customer.phoneNumber;
    if (!phoneNumber) return;
    void confirm({
      title: next ? '¿Activar este número?' : '¿Inactivar este número?',
      description: next
        ? 'Vuelve a recibir campañas en TODAS las tiendas donde está registrado, no sólo en esta. Si se dio de baja respondiendo STOP no se puede reactivar desde aquí.'
        : 'Deja de recibir campañas en TODAS las tiendas donde está registrado, no sólo en esta.',
      details: [['Número', formatPhone(phoneNumber)]],
      confirmLabel: next ? 'Activar en todas las tiendas' : 'Inactivar en todas las tiendas',
      severity: next ? 'primary' : 'warning',
      action: () => toggleActive.mutateAsync({ phoneNumber, active: next }),
    });
  };

  return (
    <Stack gap={2}>
      <DirectoryFilters
        stats={list.data?.stats}
        value={filter}
        onChange={(next) => {
          setFilter(next);
          setPage(1);
        }}
      />
      <DirectoryTable
        customers={list.data?.data ?? []}
        total={list.data?.total ?? 0}
        page={list.data?.page || page}
        limit={limit}
        search={search}
        loading={list.isPending}
        refreshing={list.isFetching && !list.isPending}
        isError={list.isError}
        empty={emptyMessage(debouncedSearch, filter)}
        onRetry={() => void list.refetch()}
        onSearchChange={(next) => {
          setSearch(next);
          setPage(1);
        }}
        onPageChange={setPage}
        onLimitChange={(next) => {
          setLimit(next);
          setPage(1);
        }}
        onToggleCampaigns={handleToggle}
      />
    </Stack>
  );
}
