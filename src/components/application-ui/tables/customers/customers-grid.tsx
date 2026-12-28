'use client';

import { useConfirm } from '@/components/base/confirm';
import { useAuth } from '@/hooks/use-auth';
import { useDebouncedValue } from '@/hooks/useDebounceValue';
import { Box, Button, CircularProgress, Unstable_Grid2 as Grid } from '@mui/material';
import { useState } from 'react';
import BulkDeactivateDialog from './bulk-deactivate-dialog';
import ExportCustomersDialog from './export-customers-dialog';
import Results, { formatPhone, type CustomerRow } from './results';
import {
  useCustomersExport,
  useCustomersList,
  useToggleCustomerActive,
} from './use-customers-directory';

interface CustomersGridProps {
  storeId: string;
  storeName?: string;
}

// La base completa (números reales) sigue siendo sólo para Juan; el resto exporta la parcial.
// OJO: es un filtro de pantalla. El listado que alimenta el PDF es el mismo del directorio.
const FULL_EXPORT_EMAIL = 'juancarlos@sweepstouch.com';

/** Contenedor del directorio: estado de la tabla, queries y acciones por fila. */
export default function CustomersGrid({ storeId, storeName }: CustomersGridProps) {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [search, setSearch] = useState('');
  // Debounce: el backend busca con $regex — sin esto dispara una query por tecla.
  const debouncedSearch = useDebouncedValue(search.trim(), 350);
  const [exportOpen, setExportOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);

  const { user } = useAuth();
  const confirm = useConfirm();

  const list = useCustomersList(storeId, page, limit, debouncedSearch);
  const toggleActive = useToggleCustomerActive(storeId);
  const exportPdf = useCustomersExport(storeId, storeName);

  // `active` es del número, no de la tienda: se avisa antes de tocarlo. Si falla (p. ej. el
  // número se dio de baja con STOP) el diálogo queda abierto con el motivo.
  const handleToggleActive = (customer: CustomerRow, next: boolean) => {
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

  // Sólo la primera carga: después la tabla conserva la página anterior mientras llega la nueva.
  if (list.isPending) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        height="300px"
      >
        <CircularProgress size={48} />
      </Box>
    );
  }

  return (
    <Grid
      container
      spacing={2}
    >
      <Grid
        xs={12}
        display="flex"
        justifyContent="flex-end"
      >
        <Button
          variant="outlined"
          color="warning"
          onClick={() => setBulkOpen(true)}
        >
          Inactivar en bloque
        </Button>
      </Grid>
      <Grid xs={12}>
        <Results
          onExportPdf={() => setExportOpen(true)}
          exporting={exportPdf.isPending}
          customers={list.data?.data || []}
          total={list.data?.total || 0}
          stats={list.data?.stats}
          page={list.data?.page || page}
          limit={limit}
          onPageChange={setPage}
          onLimitChange={(l) => {
            setLimit(l);
            setPage(1);
          }}
          search={search}
          onSearchChange={(s) => {
            setSearch(s);
            setPage(1);
          }}
          isLoading={list.isFetching}
          isError={list.isError}
          onRetry={() => void list.refetch()}
          onToggleActive={handleToggleActive}
        />
      </Grid>

      {exportOpen && (
        <ExportCustomersDialog
          canExportFull={user?.email === FULL_EXPORT_EMAIL}
          exporting={exportPdf.isPending}
          onExport={(kind) => exportPdf.mutate(kind, { onSuccess: () => setExportOpen(false) })}
          onClose={() => setExportOpen(false)}
        />
      )}

      {bulkOpen && (
        <BulkDeactivateDialog
          storeId={storeId}
          onClose={() => setBulkOpen(false)}
        />
      )}
    </Grid>
  );
}
