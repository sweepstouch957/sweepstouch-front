'use client';

import {
  Box,
  Button,
  LinearProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { formatDateTime } from '@/components/application-ui/tables/cashiers/cashier-helpers';
import { useCashierRewardProgress, useCashierRewards } from '@/hooks/fetching/cashiers/useCashierRewards';
import { formatYmd } from '@/utils/ymd-range';
import { kitButton, StatusPill } from '../../panel-kit';
import { kitHintSx, kitTableSx } from './table-kit';
import { isRewardPaid, usePayReward } from './use-prizes';

interface Props {
  cashierId: string;
  cashierName: string;
  storeId?: string;
}

const count = (value: number) => value.toLocaleString('es');

/** Avance hacia el siguiente premio y premios ya ganados, con su pago. */
export function CashierPrizes({ cashierId, cashierName, storeId }: Props) {
  const progress = useCashierRewardProgress(cashierId, storeId);
  const rewards = useCashierRewards(cashierId, storeId);
  const { askPay, isPaying } = usePayReward();

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
      {progress.isLoading ? (
        <Typography sx={kitHintSx}>Cargando el avance…</Typography>
      ) : progress.isError ? (
        <Typography sx={{ ...kitHintSx, color: 'error.main' }}>No se pudo obtener el avance.</Typography>
      ) : progress.data ? (
        <Box>
          <Typography sx={{ fontSize: 13 }}>
            Lleva <b>{count(progress.data.current)}</b> de {count(progress.data.goal)} números nuevos para su
            siguiente premio: le faltan {count(Math.max(0, progress.data.goal - progress.data.current))}.
          </Typography>
          <LinearProgress
            variant="determinate"
            value={Math.max(0, Math.min(100, progress.data.percent))}
            aria-label="Avance hacia el siguiente premio"
            sx={{ mt: 0.75, height: 6, borderRadius: 3 }}
          />
          <Typography sx={{ ...kitHintSx, mt: 0.75 }}>
            Se cuentan desde el {formatYmd(progress.data.since.slice(0, 10))}:{' '}
            {count(progress.data.totalNewSinceBaseline)} números nuevos en total y{' '}
            {count(progress.data.earnedRewards)} premios ganados.
          </Typography>
        </Box>
      ) : null}

      {rewards.isLoading ? (
        <Typography sx={kitHintSx}>Cargando los premios…</Typography>
      ) : rewards.isError ? (
        <Typography sx={{ ...kitHintSx, color: 'error.main' }}>No se pudo cargar la lista de premios.</Typography>
      ) : rewards.data?.length ? (
        <TableContainer sx={{ border: '1px solid', borderColor: 'divider', borderRadius: '12px' }}>
          <Table sx={{ ...kitTableSx, minWidth: 620 }}>
            <TableHead>
              <TableRow>
                <TableCell>Premio por</TableCell>
                <TableCell>Lo ganó</TableCell>
                <TableCell>Estado</TableCell>
                <TableCell>Notas</TableCell>
                <TableCell align="right" />
              </TableRow>
            </TableHead>
            <TableBody>
              {rewards.data.map((reward) => {
                const paid = isRewardPaid(reward);
                return (
                  <TableRow key={reward._id}>
                    <TableCell sx={{ fontWeight: 700 }}>{count(reward.countAtAchievement)} números nuevos</TableCell>
                    <TableCell>{formatDateTime(reward.achievedAt)}</TableCell>
                    <TableCell>
                      <StatusPill
                        label={paid ? 'Pagado' : 'Por pagar'}
                        tone={paid ? 'success' : 'warning'}
                      />
                      {paid && reward.paidAt && (
                        <Box sx={{ mt: 0.25, fontSize: 12, color: 'text.secondary' }}>
                          {formatDateTime(reward.paidAt)}
                        </Box>
                      )}
                    </TableCell>
                    <TableCell>{reward.notes ?? '—'}</TableCell>
                    <TableCell align="right">
                      {!paid && (
                        <Button
                          sx={{ ...kitButton.outline, minHeight: 34 }}
                          disabled={isPaying}
                          onClick={() => askPay(cashierName, reward)}
                        >
                          Marcar pagada
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      ) : (
        <Typography sx={kitHintSx}>Todavía no ganó ningún premio.</Typography>
      )}
    </Box>
  );
}
