import CustomersGrid from '@/components/application-ui/tables/customers/customers-grid';
import { customersKey } from '@/components/application-ui/tables/customers/use-customers-directory';
import {
  AutoFixHighRounded,
  DeleteSweepRounded,
  SettingsBackupRestoreRounded,
  TroubleshootRounded,
  TuneRounded,
  VerifiedUserRounded,
} from '@mui/icons-material';
import CleaningServicesRoundedIcon from '@mui/icons-material/CleaningServicesRounded';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import InsightsRoundedIcon from '@mui/icons-material/InsightsRounded';
import ShareRoundedIcon from '@mui/icons-material/ShareRounded';
import { Box, Button, Paper, Stack, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { useQueryClient } from '@tanstack/react-query';
import dynamic from 'next/dynamic';
import NextLink from 'next/link';
import { useState, type FC, type ReactElement } from 'react';
import AnalisisNumerosModal from './analisis-numeros-modal';
import AuditoriaNumerosModal from './auditoria-numeros-modal';
import BulkInactivateModal from './bulk-inactivate-modal';
import DepurarPhonesModal from './depurar-phones-modal';
import { ImportCustomersModal } from './import-customers-modal';
import LinktreeAliasCard from './linktree-alias-card';
import NormalizeFormatModal from './normalize-format-modal';
import ReactivarPhonesModal from './reactivar-phones-modal';
import StoreFlyerCard from './store-flyer-card';

// Dashboard de clientes (KPIs, listas, puntos, top clientes y productos): se baja al abrirlo.
const CustomersDashboardDialog = dynamic(() => import('./customers-dashboard-dialog'), { ssr: false });

interface CustomersPanelProps {
  storeId: string;
  storeName?: string;
  slug?: string;
  linktreeStoreSlug?: string;
}

type ModalKey =
  | 'dashboard'
  | 'import'
  | 'normalize'
  | 'bulk'
  | 'reactivar'
  | 'depurar'
  | 'analisis'
  | 'auditoria';

type MaintenanceAction = {
  key: ModalKey;
  label: string;
  help: string;
  color: 'warning' | 'info' | 'success' | 'error' | 'primary';
  icon: ReactElement;
};

// Cada herramienta dice exactamente qué hace: varias apagan clientes y no se parecen entre sí.
const MAINTENANCE_ACTIONS: MaintenanceAction[] = [
  {
    key: 'normalize',
    label: 'Arreglar formato',
    help: 'Corrige el formato de los teléfonos guardados. No activa ni inactiva a nadie.',
    color: 'warning',
    icon: <AutoFixHighRounded />,
  },
  {
    key: 'bulk',
    label: 'Activar / inactivar en bloque',
    help: 'Activa o inactiva clientes a partir de una lista de teléfonos. Nunca reactiva a quien respondió STOP.',
    color: 'info',
    icon: <DeleteSweepRounded />,
  },
  {
    key: 'reactivar',
    label: 'Reactivar apagados',
    help: 'Vuelve a activar números que se apagaron por fallas temporales de entrega. Nunca reactiva a quien respondió STOP ni a los inactivados a mano.',
    color: 'success',
    icon: <SettingsBackupRestoreRounded />,
  },
  {
    key: 'depurar',
    label: 'Depurar números',
    help: 'Inactiva los números que fallaron en las campañas de un rango de fechas, según los reportes de entrega.',
    color: 'error',
    icon: <CleaningServicesRoundedIcon />,
  },
  {
    key: 'analisis',
    label: 'Analizar números',
    help: 'Clasifica bajas (STOP), inválidos y reincidentes, y permite quitarlos de esta tienda.',
    color: 'error',
    icon: <TroubleshootRounded />,
  },
  {
    key: 'auditoria',
    label: 'Depuración sin campaña',
    help: 'Pregunta a la operadora (Infobip) qué números existen antes de la primera campaña. Para bases importadas que nunca recibieron un SMS. Tiene costo.',
    color: 'primary',
    icon: <VerifiedUserRounded />,
  },
];

const headerButtonSx = { borderRadius: 2, textTransform: 'none', fontWeight: 700, px: 3 } as const;

const CustomersPanel: FC<CustomersPanelProps> = ({ storeId, storeName, slug, linktreeStoreSlug }) => {
  const [modal, setModal] = useState<ModalKey | null>(null);
  const queryClient = useQueryClient();
  const close = () => setModal(null);

  return (
    <Box p={{ xs: 2, md: 3 }}>
      {/* Header: título + CTA principal */}
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'stretch', sm: 'center' }}
        mb={2.5}
        gap={2}
      >
        <Box>
          <Typography variant="h4"
fontWeight={800}
color="text.primary">
            Directorio de Clientes
          </Typography>
          {storeName && (
            <Typography variant="body2"
color="text.secondary"
noWrap>
              {storeName}
            </Typography>
          )}
        </Box>
        <Stack direction={{ xs: 'column', sm: 'row' }}
gap={1.5}>
          <Button
            variant="outlined"
            color="primary"
            size="large"
            startIcon={<InsightsRoundedIcon />}
            onClick={() => setModal('dashboard')}
            sx={headerButtonSx}
          >
            Dashboard
          </Button>
          {/* La base ya cargada también se puede activar sin importar nada:
              dándole acceso a otra tienda que sí manda campañas. */}
          <Button
            component={NextLink}
            href={`/admin/applications/audience-share?from=${storeId}`}
            variant="outlined"
            color="primary"
            size="large"
            startIcon={<ShareRoundedIcon />}
            sx={headerButtonSx}
          >
            Compartir base
          </Button>
          <Button
            variant="contained"
            color="primary"
            size="large"
            startIcon={<CloudUploadIcon />}
            onClick={() => setModal('import')}
            sx={headerButtonSx}
          >
            Importar Excel
          </Button>
        </Stack>
      </Stack>

      {/* Toolbar de mantenimiento */}
      <Paper
        variant="outlined"
        sx={{
          p: { xs: 1.5, sm: 2 },
          mb: 3,
          borderRadius: 3,
          bgcolor: (t) => alpha(t.palette.text.primary, 0.015),
        }}
      >
        <Stack direction="row"
alignItems="center"
gap={1}
mb={1.5}
color="text.secondary">
          <TuneRounded fontSize="small" />
          <Typography variant="overline"
fontWeight={700}
letterSpacing={0.8}>
            Herramientas de mantenimiento
          </Typography>
        </Stack>
        <Box
          display="grid"
          gridTemplateColumns={{ xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' }}
          gap={1.5}
        >
          {MAINTENANCE_ACTIONS.map((a) => (
            <Tooltip key={a.key}
title={a.help}
arrow>
              <Button
                variant="outlined"
                color={a.color}
                startIcon={a.icon}
                onClick={() => setModal(a.key)}
                sx={{
                  borderRadius: 2,
                  textTransform: 'none',
                  fontWeight: 600,
                  py: 1.1,
                  justifyContent: 'flex-start',
                  bgcolor: 'background.paper',
                }}
              >
                {a.label}
              </Button>
            </Tooltip>
          ))}
        </Box>
      </Paper>

      <StoreFlyerCard storeId={storeId} />

      <LinktreeAliasCard storeId={storeId}
slug={slug}
linktreeStoreSlug={linktreeStoreSlug} />

      <CustomersGrid storeId={storeId}
storeName={storeName} />

      {/* Cada ventana se monta sólo mientras está abierta: al cerrar no queda estado viejo. */}
      {modal === 'dashboard' && (
        <CustomersDashboardDialog open
onClose={close}
storeSlug={slug || ''}
storeName={storeName} />
      )}
      {modal === 'import' && <ImportCustomersModal storeId={storeId}
onClose={close} />}
      {modal === 'normalize' && (
        <NormalizeFormatModal storeId={storeId}
storeName={storeName}
onClose={close} />
      )}
      {modal === 'bulk' && <BulkInactivateModal storeId={storeId}
storeName={storeName}
onClose={close} />}
      {modal === 'reactivar' && (
        <ReactivarPhonesModal storeId={storeId}
storeName={storeName}
onClose={close} />
      )}
      {modal === 'analisis' && <AnalisisNumerosModal storeId={storeId}
onClose={close} />}
      {modal === 'auditoria' && (
        <AuditoriaNumerosModal storeId={storeId}
storeName={storeName}
onClose={close} />
      )}
      <DepurarPhonesModal
        open={modal === 'depurar'}
        onClose={close}
        storeId={storeId}
        storeName={storeName}
        onSuccess={() => queryClient.invalidateQueries({ queryKey: customersKey(storeId) })}
      />
    </Box>
  );
};

export default CustomersPanel;
