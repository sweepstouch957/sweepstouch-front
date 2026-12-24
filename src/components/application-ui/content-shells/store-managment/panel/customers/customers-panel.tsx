'use client';

import BulkDeactivateDialog from '@/components/application-ui/tables/customers/bulk-deactivate-dialog';
import { customersKey } from '@/components/application-ui/tables/customers/use-customers-directory';
import { Box, Button, Stack } from '@mui/material';
import { useQueryClient } from '@tanstack/react-query';
import dynamic from 'next/dynamic';
import NextLink from 'next/link';
import { useState, type FC } from 'react';
import { kitButton, Segmented } from '../../panel-kit';
import { SectionActions } from '../../SectionFrame';
import AnalisisNumerosModal from './analisis-numeros-modal';
import AuditoriaNumerosModal from './auditoria-numeros-modal';
import BulkInactivateModal from './bulk-inactivate-modal';
import CleanupTab, { type CleanupTool } from './cleanup-tab';
import CustomersDirectory from './customers-directory';
import DepurarPhonesModal from './depurar-phones-modal';
import ExportCustomersAction from './export-customers-action';
import { ImportCustomersModal } from './import-customers-modal';
import MoreTools, { ToolSection } from './more-tools';
import NormalizeFormatModal from './normalize-format-modal';
import ReactivarPhonesModal from './reactivar-phones-modal';
import StoreFlyerCard from './store-flyer-card';

// Resumen de clientes (listas, puntos, top clientes y productos): se baja al abrirlo.
const CustomersDashboardDialog = dynamic(() => import('./customers-dashboard-dialog'), { ssr: false });

interface CustomersPanelProps {
  storeId: string;
  storeName?: string;
  slug?: string;
}

type Tab = 'dir' | 'clean';
type ModalKey = 'dashboard' | 'import' | 'reactivar' | CleanupTool;

const TABS: { value: Tab; label: string }[] = [
  { value: 'dir', label: 'Directorio' },
  { value: 'clean', label: 'Limpieza de la base' },
];

/**
 * Sección Clientes: el directorio (quién recibe campañas) y la limpieza de la base.
 * El título, la descripción y los márgenes los pone `SectionFrame`.
 */
const CustomersPanel: FC<CustomersPanelProps> = ({ storeId, storeName, slug }) => {
  const [tab, setTab] = useState<Tab>('dir');
  const [modal, setModal] = useState<ModalKey | null>(null);
  const queryClient = useQueryClient();
  const close = () => setModal(null);

  return (
    <Stack gap={2}>
      <SectionActions>
        {/* La base ya cargada también se puede activar sin importar nada:
            dándole acceso a otra tienda que sí manda campañas. */}
        <Button
          component={NextLink}
          href={`/admin/applications/audience-share?from=${storeId}`}
          sx={kitButton.outline}
        >
          Compartir base
        </Button>
        <ExportCustomersAction
          storeId={storeId}
          storeName={storeName}
        />
        <Button
          onClick={() => setModal('import')}
          sx={kitButton.primary}
        >
          Importar clientes
        </Button>
      </SectionActions>

      <Box>
        <Segmented<Tab>
          ariaLabel="Vista de clientes"
          value={tab}
          onChange={setTab}
          options={TABS}
        />
      </Box>

      {tab === 'dir' ? (
        <CustomersDirectory storeId={storeId} />
      ) : (
        <CleanupTab
          onPick={setModal}
          onReactivate={() => setModal('reactivar')}
        />
      )}

      <MoreTools hint="Resumen de clientes y el flyer que muestra el linktree.">
        <ToolSection
          title="Resumen de clientes"
          hint="Listas, puntos dados y canjeados, quién compra más y qué productos se llevan."
          action={
            <Button
              onClick={() => setModal('dashboard')}
              sx={kitButton.outline}
            >
              Ver resumen
            </Button>
          }
        />
        <StoreFlyerCard storeId={storeId} />
      </MoreTools>

      {/* Cada ventana se monta sólo mientras está abierta: al cerrar no queda estado viejo. */}
      {modal === 'dashboard' && (
        <CustomersDashboardDialog
          open
          onClose={close}
          storeSlug={slug || ''}
          storeName={storeName}
        />
      )}
      {modal === 'import' && (
        <ImportCustomersModal
          storeId={storeId}
          onClose={close}
        />
      )}
      {modal === 'normalize' && (
        <NormalizeFormatModal
          storeId={storeId}
          storeName={storeName}
          onClose={close}
        />
      )}
      {modal === 'bulk' && (
        <BulkInactivateModal
          storeId={storeId}
          storeName={storeName}
          onClose={close}
        />
      )}
      {modal === 'bulkDate' && (
        <BulkDeactivateDialog
          storeId={storeId}
          onClose={close}
        />
      )}
      {modal === 'reactivar' && (
        <ReactivarPhonesModal
          storeId={storeId}
          storeName={storeName}
          onClose={close}
        />
      )}
      {modal === 'analisis' && (
        <AnalisisNumerosModal
          storeId={storeId}
          onClose={close}
        />
      )}
      {modal === 'auditoria' && (
        <AuditoriaNumerosModal
          storeId={storeId}
          storeName={storeName}
          onClose={close}
        />
      )}
      <DepurarPhonesModal
        open={modal === 'depurar'}
        onClose={close}
        storeId={storeId}
        storeName={storeName}
        onSuccess={() => queryClient.invalidateQueries({ queryKey: customersKey(storeId) })}
      />
    </Stack>
  );
};

export default CustomersPanel;
