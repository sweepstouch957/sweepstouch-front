'use client';

import {
  kitButton,
  PageHeader,
  PanelCard,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { useConfirm } from '@/components/base/confirm';
import { useCustomization } from '@/hooks/use-customization';
import { useDebouncedValue } from '@/hooks/useDebounceValue';
import { routes } from '@/router/routes';
import type { StoreContract } from '@/services/store.service';
import { Button, Container, Stack } from '@mui/material';
import NextLink from 'next/link';
import { useState } from 'react';
import { emptyMessage, type StatusFilter } from './constants';
import ContractDetailDialog from './contract-detail-dialog';
import ContractFilters from './contract-filters';
import ContractStats from './contract-stats';
import ContractsList from './contracts-list';
import {
  useChangeContractStatus,
  useContracts,
  useContractStats,
  useDeleteContract,
} from './use-contracts';

/**
 * Pantalla Contratos: los pedidos de instalación de las tiendas, con sus contadores,
 * el buscador, el filtro por estado y la lista. Es el único archivo de la carpeta que
 * conoce las consultas; el resto recibe datos y avisa por props.
 */
export default function StoreContracts() {
  const customization = useCustomization();
  const confirm = useConfirm();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [viewing, setViewing] = useState<StoreContract | null>(null);
  // Sin la espera se dispara una consulta al servidor por cada tecla.
  const debouncedSearch = useDebouncedValue(search.trim(), 350);

  const stats = useContractStats();
  const list = useContracts({ page, search: debouncedSearch, status });
  const changeStatus = useChangeContractStatus();
  const deleteContract = useDeleteContract();

  const totalPages = Math.max(1, list.data?.totalPages ?? 1);
  // Si se borró lo último de la última página, se retrocede en vez de mostrarla vacía.
  if (list.data && !list.isPlaceholderData && page > totalPages) setPage(totalPages);

  const askDelete = (contract: StoreContract) =>
    void confirm({
      title: '¿Borrar este contrato?',
      description: 'Se borra para siempre y no se puede recuperar.',
      details: [['Tienda', contract.storeName]],
      confirmLabel: 'Sí, borrar',
      cancelLabel: 'No, conservar',
      severity: 'error',
      action: () => deleteContract.mutateAsync(contract._id),
    });

  return (
    <Container
      maxWidth={customization.stretch ? false : 'xl'}
      sx={{ pt: { xs: 1, sm: 1.5 }, pb: { xs: 2, sm: 3 } }}
    >
      <Stack gap={2}>
        <PageHeader
          eyebrow="Tiendas"
          title="Contratos"
          description="Contratos de instalación de las tiendas. Cada uno avanza de pendiente a por firmar y termina firmado o cancelado."
          actions={
            <Button
              component={NextLink}
              href={routes.admin.management.stores['contracts-create']}
              sx={kitButton.primary}
            >
              Nuevo contrato
            </Button>
          }
        />

        <ContractStats stats={stats.data} />

        <PanelCard aria-label="Lista de contratos">
          <ContractFilters
            search={search}
            status={status}
            searching={list.isFetching && !list.isPending}
            onSearchChange={(next) => {
              setSearch(next);
              setPage(1);
            }}
            onStatusChange={(next) => {
              setStatus(next);
              setPage(1);
            }}
          />
          <ContractsList
            contracts={list.data?.data ?? []}
            loading={list.isPending}
            isError={list.isError}
            empty={emptyMessage(debouncedSearch, status)}
            page={page}
            totalPages={totalPages}
            total={list.data?.total ?? 0}
            onRetry={() => void list.refetch()}
            onPageChange={setPage}
            onChangeStatus={(contract, next) => changeStatus.mutate({ id: contract._id, status: next })}
            onView={setViewing}
            onDelete={askDelete}
          />
        </PanelCard>
      </Stack>

      {/* Se monta sólo mientras está abierto: al cerrar no queda estado viejo. */}
      {viewing && (
        <ContractDetailDialog
          contract={viewing}
          onClose={() => setViewing(null)}
        />
      )}
    </Container>
  );
}
