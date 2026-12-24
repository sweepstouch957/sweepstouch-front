'use client';

import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import PaidIcon from '@mui/icons-material/Paid';
import {
  Button,
  Chip,
  CircularProgress,
  LinearProgress,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { useConfirm } from '@/components/base/confirm';
import {
  useCashierRewardProgress,
  useCashierRewards,
  useMarkRewardPaid,
} from '@/hooks/fetching/cashiers/useCashierRewards';
import type { CashierReward } from '@/services/rewards.service';
import { formatYmd } from '@/utils/ymd-range';
import { formatDateTime } from './cashier-helpers';

function Status({ loading, text }: { loading?: boolean; text: string }) {
  return (
    <Stack direction="row"
gap={1}
alignItems="center">
      {loading ? <CircularProgress size={16} /> : <ErrorOutlineIcon fontSize="small"
color="error" />}
      <Typography variant="caption"
color={loading ? 'text.secondary' : 'error'}>
        {text}
      </Typography>
    </Stack>
  );
}

interface Props {
  cashierId: string;
  cashierName: string;
  storeId?: string;
}

/** Progreso hacia la siguiente recompensa y recompensas ya logradas, con su pago. */
export function CashierRewardsSection({ cashierId, cashierName, storeId }: Props) {
  const confirm = useConfirm();
  const progress = useCashierRewardProgress(cashierId, storeId);
  const rewards = useCashierRewards(cashierId, storeId);
  const markPaid = useMarkRewardPaid();

  // Marcar pagada es dinero y no se deshace desde el panel: se confirma antes.
  const askMarkPaid = (reward: CashierReward) =>
    confirm({
      title: '¿Marcar recompensa como pagada?',
      description: 'Queda registrada como pagada hoy y no se puede deshacer desde el panel.',
      details: [
        ['Cajera', cashierName],
        ['Recompensa por', `${reward.countAtAchievement.toLocaleString('es')} números nuevos`],
        ['Lograda el', formatDateTime(reward.achievedAt)],
      ],
      severity: 'primary',
      confirmLabel: 'Sí, ya se pagó',
      action: () => markPaid.mutateAsync(reward._id),
    });

  return (
    <Stack gap={1.5}>
      <Stack direction="row"
alignItems="center"
gap={1}>
        <PaidIcon fontSize="small" />
        <Typography variant="subtitle1"
fontWeight={800}>
          Recompensas
        </Typography>
      </Stack>

      {progress.isLoading ? (
        <Status loading
text="Cargando progreso de recompensas…" />
      ) : progress.isError ? (
        <Status text="No se pudo obtener el progreso." />
      ) : progress.data ? (
        <Stack gap={0.5}>
          <Typography variant="body2"
color="text.secondary">
            Números nuevos contados desde el <b>{formatYmd(progress.data.since.slice(0, 10))}</b>
          </Typography>
          <LinearProgress variant="determinate"
value={Math.max(0, Math.min(100, progress.data.percent))} />
          <Typography variant="caption"
color="text.secondary">
            {progress.data.current.toLocaleString('es')} / {progress.data.goal.toLocaleString('es')} para la
            siguiente recompensa ({progress.data.percent}%)
          </Typography>
          <Stack direction="row"
gap={1}
flexWrap="wrap"
mt={0.5}>
            <Chip size="small"
label={`Recompensas logradas: ${progress.data.earnedRewards}`} />
            <Chip
              size="small"
              color="success"
              label={`Números nuevos acumulados: ${progress.data.totalNewSinceBaseline.toLocaleString('es')}`}
            />
          </Stack>
        </Stack>
      ) : null}

      {rewards.isLoading ? (
        <Status loading
text="Cargando recompensas…" />
      ) : rewards.isError ? (
        <Status text="No se pudo cargar el listado de recompensas." />
      ) : rewards.data?.length ? (
        <TableContainer component={Paper}
sx={{ borderRadius: 2 }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Números nuevos</TableCell>
                <TableCell>Inicio del período</TableCell>
                <TableCell>Lograda</TableCell>
                <TableCell>Estado</TableCell>
                <TableCell>Pagada</TableCell>
                <TableCell>Notas</TableCell>
                <TableCell align="center"
width={160} />
              </TableRow>
            </TableHead>
            <TableBody>
              {rewards.data.map((reward) => {
                const paid = reward.status === 'paid' || Boolean(reward.paidAt);
                return (
                  <TableRow key={reward._id}>
                    <TableCell>
                      <Typography fontWeight={600}>{reward.countAtAchievement.toLocaleString('es')}</Typography>
                    </TableCell>
                    <TableCell>{formatDateTime(reward.periodStart)}</TableCell>
                    <TableCell>{formatDateTime(reward.achievedAt)}</TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        color={paid ? 'success' : 'default'}
                        icon={paid ? <CheckCircleIcon /> : undefined}
                        label={paid ? 'Pagada' : 'Pendiente'}
                      />
                    </TableCell>
                    <TableCell>{formatDateTime(reward.paidAt)}</TableCell>
                    <TableCell>{reward.notes ?? '—'}</TableCell>
                    <TableCell align="center">
                      <Button
                        size="small"
                        variant="contained"
                        startIcon={<PaidIcon />}
                        disabled={paid || markPaid.isPending}
                        onClick={() => askMarkPaid(reward)}
                      >
                        Marcar pagada
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      ) : (
        <Typography variant="body2"
color="text.secondary">
          Aún no hay recompensas logradas.
        </Typography>
      )}
    </Stack>
  );
}
