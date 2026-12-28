'use client';

import DownloadIcon from '@mui/icons-material/Download';
import {
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Stack,
  Typography,
} from '@mui/material';
import { useCashierStats } from '@/hooks/fetching/cashiers/useCashiers';
import type { CashierRankingItem } from '@/services/cashier.service';
import { formatRangeLabel } from '@/utils/ymd-range';
import { CashierRewardsSection } from './CashierRewardsSection';
import { CashierPhoneAuditSection, CashierStatsSection } from './CashierStatsSection';
import { useExportCashierNumbers } from './use-cashier-numbers-export';

interface Props {
  cashier: Pick<CashierRankingItem, 'cashierId' | 'name' | 'email' | 'accessCode' | 'phoneAudit'>;
  /** Rango del panel, días locales 'YYYY-MM-DD'. */
  startDate: string;
  endDate: string;
  storeId?: string;
  onClose: () => void;
}

// ponytail: host de las fotos de perfil fijo, igual que antes; pasarlo a config cuando exista una.
const PROFILE_IMAGE_BASE = 'https://api2.sweepstouch.com/uploads/';

/**
 * Detalle de una cajera en el rango del panel. Se monta sólo mientras está abierto,
 * así que cerrado no consulta ni refresca nada.
 */
export default function CashierDetailsDialog({ cashier, startDate, endDate, storeId, onClose }: Props) {
  const stats = useCashierStats(cashier.cashierId, { startDate, endDate, storeId });
  const exportNumbers = useExportCashierNumbers();

  const user = stats.data?.user;
  const name = cashier.name ?? user?.name ?? '—';
  const audit = cashier.phoneAudit;

  return (
    <Dialog open
onClose={onClose}
maxWidth="md"
fullWidth>
      <DialogTitle>Detalles de cajera</DialogTitle>
      <DialogContent dividers>
        <Stack direction="row"
alignItems="center"
gap={2}
mb={2}>
          <Avatar
            sx={{ width: 56, height: 56, bgcolor: 'primary.main', fontWeight: 800 }}
            src={user?.profileImage ? `${PROFILE_IMAGE_BASE}${user.profileImage}` : undefined}
          >
            {name.trim()[0]?.toUpperCase() ?? 'C'}
          </Avatar>
          <Box>
            <Typography variant="h6"
fontWeight={800}>
              {name}
            </Typography>
            <Stack direction="row"
gap={1}
flexWrap="wrap">
              <Chip label={cashier.email || user?.email || 'Sin email'}
size="small" />
              <Chip
                label={`Código de acceso: ${cashier.accessCode || user?.accessCode || '—'}`}
                size="small"
                color="secondary"
                variant="outlined"
              />
              <Chip label={formatRangeLabel({ start: startDate, end: endDate })}
size="small"
variant="outlined" />
            </Stack>
          </Box>
        </Stack>

        <CashierStatsSection stats={stats.data}
isLoading={stats.isLoading}
isError={stats.isError} />
        {audit && audit.totalRegistered > 0 && <CashierPhoneAuditSection audit={audit} />}

        <Divider sx={{ my: 2 }} />
        <CashierRewardsSection cashierId={cashier.cashierId}
cashierName={name}
storeId={storeId} />
      </DialogContent>

      <DialogActions sx={{ justifyContent: 'space-between', px: 3, pb: 2 }}>
        <Button
          variant="outlined"
          startIcon={exportNumbers.isPending ? <CircularProgress size={16} /> : <DownloadIcon />}
          disabled={exportNumbers.isPending}
          onClick={() =>
            exportNumbers.mutate({ cashierId: cashier.cashierId, cashierName: cashier.name, startDate, endDate, storeId })
          }
        >
          {exportNumbers.isPending ? 'Exportando…' : 'Exportar números (CSV)'}
        </Button>
        <Button onClick={onClose}
variant="contained"
color="inherit">
          Cerrar
        </Button>
      </DialogActions>
    </Dialog>
  );
}
