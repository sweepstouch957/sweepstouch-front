'use client';

import type { ReferralRewardItem } from '@/services/sweepstakes.service';
import { Box, Skeleton, Table, TableBody, TableCell, TableHead, TableRow } from '@mui/material';
import { EmptyBlock, StatusPill } from '../../panel-kit';
import { Fold, RetryAlert, tableSx } from '../rewards/form-kit';
import { REWARD_STATE_LABEL, REWARDS_LIMIT, rewardState, type RewardState } from './constants';
import { Pager, usePagedRows } from './table-parts';

const STATE_TONE: Record<RewardState, 'success' | 'warning' | 'info' | 'neutral'> = {
  redeemed: 'success',
  expired: 'warning',
  pending: 'info',
  cancelled: 'neutral',
};

const shortDate = (value?: string) =>
  value ? new Date(value).toLocaleDateString('es', { day: '2-digit', month: 'short' }) : '—';

interface Props {
  rewards?: ReferralRewardItem[];
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
}

/** Cupones emitidos, uno por fila con su código. Va plegado: se consulta de vez en cuando. */
export default function IssuedCoupons({ rewards, loading, failed, onRetry }: Props) {
  const coupons = usePagedRows(rewards ?? []);
  const total = rewards?.length ?? 0;

  const hint =
    loading || failed
      ? 'El código de cada cupón, cuándo se ganó, cuándo vence y si ya se canjeó.'
      : total >= REWARDS_LIMIT
        ? `Los últimos ${REWARDS_LIMIT} cupones: código, fechas y si ya se canjeó.`
        : `${total} ${total === 1 ? 'cupón' : 'cupones'}: código, fechas y si ya se canjeó.`;

  return (
    <Fold
      card
      title="Cupones emitidos"
      hint={hint}
    >
      {loading ? (
        <Box sx={{ px: 2.25, pb: 2 }}>
          <Skeleton
            variant="rounded"
            height={96}
          />
        </Box>
      ) : failed ? (
        <Box sx={{ px: 2, pb: 2 }}>
          <RetryAlert onRetry={onRetry}>No se pudieron cargar los cupones emitidos.</RetryAlert>
        </Box>
      ) : !total ? (
        <EmptyBlock
          title="Todavía nadie ganó el cupón"
          hint="Aquí aparece cada cupón que gane un cliente de esta tienda."
        />
      ) : (
        <>
          <Box sx={{ overflowX: 'auto', borderTop: '1px solid', borderColor: 'divider' }}>
            <Table sx={{ ...tableSx, minWidth: 420 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Código</TableCell>
                  <TableCell>Ganado</TableCell>
                  <TableCell>Vence</TableCell>
                  <TableCell>Estado</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {coupons.visible.map((r) => {
                  const state = rewardState(r);
                  return (
                    <TableRow key={r._id}>
                      <TableCell
                        component="th"
                        scope="row"
                        sx={{
                          fontFamily: 'ui-monospace, Menlo, monospace',
                          fontWeight: 700,
                          letterSpacing: '.04em',
                        }}
                      >
                        {r.code}
                      </TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>{shortDate(r.createdAt)}</TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>{shortDate(r.expiresAt)}</TableCell>
                      <TableCell>
                        <StatusPill
                          label={REWARD_STATE_LABEL[state]}
                          tone={STATE_TONE[state]}
                        />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Box>
          <Pager
            count={total}
            page={coupons.page}
            onChange={coupons.setPage}
          />
        </>
      )}
    </Fold>
  );
}
