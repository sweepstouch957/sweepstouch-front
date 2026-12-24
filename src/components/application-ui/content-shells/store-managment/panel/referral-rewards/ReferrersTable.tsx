'use client';

import type { ReferralProgramStats, ReferralRewardItem } from '@/services/sweepstakes.service';
import { Box, Skeleton, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import { useMemo } from 'react';
import { EmptyBlock, PanelCard, SectionHeader, StatusPill } from '../../panel-kit';
import { RetryAlert, tableSx } from '../rewards/form-kit';
import { couponsByCustomer, REWARD_STATE_LABEL, type RewardState } from './constants';
import { Pager, usePagedRows } from './table-parts';

const STATE_TONE: Record<RewardState, 'success' | 'warning' | 'neutral'> = {
  redeemed: 'success',
  pending: 'warning',
  expired: 'neutral',
  cancelled: 'neutral',
};

/** En el ranking "pendiente" se dice como en el diseño: el cupón está sin canjear. */
const stateLabel = (state: RewardState) =>
  state === 'pending' ? 'Sin canjear' : REWARD_STATE_LABEL[state];

interface Props {
  stats?: ReferralProgramStats;
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
  /** Cupones emitidos: de ahí sale cuántos ganó cada cliente y cómo va el último. */
  rewards?: ReferralRewardItem[];
}

/** "Quién trajo más gente": un cliente por fila, del que más invitó al que menos. */
export default function ReferrersTable({ stats, loading, failed, onRetry, rewards }: Props) {
  const referrers = usePagedRows(stats?.referrers ?? []);
  const total = stats?.referrers?.length ?? 0;
  const coupons = useMemo(() => couponsByCustomer(rewards), [rewards]);

  return (
    <PanelCard>
      <SectionHeader
        title="Quién trajo más gente"
        hint={
          // Como nodo y en su propio renglón: es largo y tiene que poder partirse.
          <Typography sx={{ flexBasis: '100%', fontSize: 12.5, color: 'text.secondary' }}>
            Un cliente por fila. «Compran aquí» sale de lo que cada invitado le contesta al bot de
            WhatsApp.
          </Typography>
        }
      />
      {loading ? (
        <Box sx={{ px: 2.25, py: 2 }}>
          <Skeleton
            variant="rounded"
            height={96}
          />
        </Box>
      ) : failed ? (
        <Box sx={{ p: 2 }}>
          <RetryAlert onRetry={onRetry}>No se pudieron cargar los resultados.</RetryAlert>
        </Box>
      ) : !total ? (
        <EmptyBlock
          title="Nadie ha invitado amigos todavía"
          hint="Cuando un cliente registre teléfonos desde su cuenta, aparece aquí."
        />
      ) : (
        <>
          <Box sx={{ overflowX: 'auto' }}>
            <Table sx={tableSx}>
              <TableHead>
                <TableRow>
                  <TableCell>Cliente</TableCell>
                  <TableCell align="right">Invitados</TableCell>
                  <TableCell align="right">Nuevos</TableCell>
                  {coupons && <TableCell align="right">Cupones</TableCell>}
                  {coupons && <TableCell>Último cupón</TableCell>}
                  <TableCell align="right">Compran aquí</TableCell>
                  <TableCell align="right">No compran</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {referrers.visible.map((r) => {
                  const won = coupons?.get(r.customerId);
                  return (
                    <TableRow key={r.customerId}>
                      <TableCell
                        component="th"
                        scope="row"
                        sx={{ fontWeight: 700 }}
                      >
                        <Box
                          component="span"
                          sx={{ textTransform: 'capitalize' }}
                        >
                          {r.name || 'Sin nombre'}
                        </Box>
                        {r.phone && (
                          <Box
                            component="span"
                            sx={{ fontWeight: 400, color: 'text.secondary', whiteSpace: 'nowrap' }}
                          >
                            {' · '}
                            {r.phone}
                          </Box>
                        )}
                      </TableCell>
                      <TableCell align="right">
                        {r.invites}
                        {r.rounds > 1 && (
                          <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
                            en {r.rounds} rondas
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell align="right">{r.newCustomers}</TableCell>
                      {coupons && <TableCell align="right">{won?.count ?? 0}</TableCell>}
                      {coupons && (
                        <TableCell>
                          {won ? (
                            <StatusPill
                              label={stateLabel(won.last)}
                              tone={STATE_TONE[won.last]}
                            />
                          ) : (
                            <Box
                              component="span"
                              sx={{ color: 'text.disabled' }}
                            >
                              Aún no gana
                            </Box>
                          )}
                        </TableCell>
                      )}
                      <TableCell align="right">{r.shopsYes}</TableCell>
                      <TableCell align="right">
                        {r.shopsNo}
                        {r.zips > 0 && (
                          <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
                            {r.zips} {r.zips === 1 ? 'dejó' : 'dejaron'} su ZIP
                          </Typography>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Box>
          <Pager
            count={total}
            page={referrers.page}
            onChange={referrers.setPage}
          />
        </>
      )}
    </PanelCard>
  );
}
