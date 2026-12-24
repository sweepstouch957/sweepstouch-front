'use client';

import ExportCustomersDialog from '@/components/application-ui/tables/customers/export-customers-dialog';
import { useCustomersExport } from '@/components/application-ui/tables/customers/use-customers-directory';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@mui/material';
import { useState } from 'react';
import { kitButton } from '../../panel-kit';

// La base completa (números reales) sigue siendo sólo para Juan; el resto exporta la parcial.
// OJO: es un filtro de pantalla. El listado que alimenta el PDF es el mismo del directorio.
const FULL_EXPORT_EMAIL = 'juancarlos@sweepstouch.com';

/** Botón "Exportar" de la cabecera: pregunta qué base y descarga el PDF de teléfonos. */
export default function ExportCustomersAction({
  storeId,
  storeName,
}: {
  storeId: string;
  storeName?: string;
}) {
  const [open, setOpen] = useState(false);
  const { user } = useAuth();
  const exportPdf = useCustomersExport(storeId, storeName);

  return (
    <>
      <Button
        onClick={() => setOpen(true)}
        disabled={exportPdf.isPending}
        sx={kitButton.outline}
      >
        {exportPdf.isPending ? 'Generando…' : 'Exportar'}
      </Button>
      {open && (
        <ExportCustomersDialog
          canExportFull={user?.email === FULL_EXPORT_EMAIL}
          exporting={exportPdf.isPending}
          onExport={(kind) => exportPdf.mutate(kind, { onSuccess: () => setOpen(false) })}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
