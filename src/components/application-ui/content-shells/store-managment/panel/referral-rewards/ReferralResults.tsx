'use client';

import type { ReferralProgramStats, ReferralRewardItem } from '@/services/sweepstakes.service';
import { tint, toneText, type SemanticRole } from '@/theme/semantic';
import CheckCircleRounded from '@mui/icons-material/CheckCircleRounded';
import GroupsRounded from '@mui/icons-material/GroupsRounded';
import LocalOfferRounded from '@mui/icons-material/LocalOfferRounded';
import PersonAddAlt1Rounded from '@mui/icons-material/PersonAddAlt1Rounded';
import {
  Alert,
  alpha,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Grid,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TablePagination,
  TableRow,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import { useState, type ReactNode } from 'react';
import { REWARD_STATE_LABEL, rewardState, type RewardState } from './constants';

const PAGE_SIZE = 25;
/** Tope del listado de cupones en el backend. */
const REWARDS_LIMIT = 500;

const REWARD_STATE_ROLE: Record<RewardState, SemanticRole | undefined> = {
  redeemed: 'success',
  cancelled: undefined,
  expired: 'warning',
  pending: 'primary',
};

const cardSx = { borderRadius: 3, border: '1px solid', borderColor: 'divider', height: '100%' };
const shortDate = (value?: string) =>
  value ? new Date(value).toLocaleDateString('es', { day: '2-digit', month: 'short' }) : '—';

/** Página actual de una lista ya cargada (el backend la entrega completa). */
function usePagedRows<T>(rows: T[]) {
  const [page, setPage] = useState(0);
  const lastPage = Math.max(0, Math.ceil(rows.length / PAGE_SIZE) - 1);
  const current = Math.min(page, lastPage);
  const offset = current * PAGE_SIZE;
  return { page: current, setPage, offset, visible: rows.slice(offset, offset + PAGE_SIZE) };
}

const Pager = ({ count, page, onChange }: { count: number; page: number; onChange: (page: number) => void }) =>
  count > PAGE_SIZE ? (
    <TablePagination
      component="div"
      count={count}
      page={page}
      onPageChange={(_, next) => onChange(next)}
      rowsPerPage={PAGE_SIZE}
      rowsPerPageOptions={[PAGE_SIZE]}
      labelDisplayedRows={({ from, to, count: total }) => `${from}–${to} de ${total}`}
    />
  ) : null;

const LoadError = ({ children, onRetry }: { children: string; onRetry: () => void }) => (
  <Alert
    severity="error"
    action={
      <Button color="inherit"
size="small"
onClick={onRetry}>
        Reintentar
      </Button>
    }
  >
    {children}
  </Alert>
);

interface Kpi {
  label: string;
  value?: number;
  sub: string;
  icon: ReactNode;
  color: string;
}

interface Props {
  stats?: ReferralProgramStats;
  statsLoading: boolean;
  statsError: boolean;
  onRetryStats: () => void;
  rewards?: ReferralRewardItem[];
  rewardsLoading: boolean;
  rewardsError: boolean;
  onRetryRewards: () => void;
  /** Conteos de respaldo que vienen con la configuración. */
  fallback?: { awarded: number; redeemed: number };
}

export default function ReferralResults({
  stats,
  statsLoading,
  statsError,
  onRetryStats,
  rewards,
  rewardsLoading,
  rewardsError,
  onRetryRewards,
  fallback,
}: Props) {
  const theme = useTheme();
  const referrers = usePagedRows(stats?.referrers ?? []);
  const coupons = usePagedRows(rewards ?? []);
  const referrerCount = stats?.referrers?.length ?? 0;
  const couponCount = rewards?.length ?? 0;

  const kpis: Kpi[] = [
    { label: 'Invitados', value: stats?.totals.invites, sub: 'teléfonos que registraron los clientes', icon: <GroupsRounded fontSize="small" />, color: theme.palette.primary.main },
    { label: 'Nuevos en la base', value: stats?.totals.newCustomers, sub: 'no estaban en la tienda', icon: <PersonAddAlt1Rounded fontSize="small" />, color: theme.palette.info.main },
    { label: 'Cupones ganados', value: stats?.totals.coupons ?? fallback?.awarded, sub: 'cupones emitidos', icon: <LocalOfferRounded fontSize="small" />, color: theme.palette.warning.main },
    { label: 'Canjeados en caja', value: stats?.totals.redeemed ?? fallback?.redeemed, sub: 'canjeados por una cajera', icon: <CheckCircleRounded fontSize="small" />, color: theme.palette.success.main },
  ];

  return (
    <Stack spacing={2.5}>
      {/* KPIs. Nada de `caption`: el tema lo pone en mayúsculas. */}
      <Grid container
spacing={2}>
        {kpis.map((m) => (
          <Grid item
xs={6}
md={3}
key={m.label}>
            <Card elevation={0}
sx={cardSx}>
              <CardContent sx={{ p: '18px !important', display: 'flex', gap: 1.5, alignItems: 'flex-start' }}>
                <Avatar sx={{ width: 40, height: 40, bgcolor: alpha(m.color, 0.12), color: m.color }}>{m.icon}</Avatar>
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="body2"
sx={{ fontSize: 12.5, fontWeight: 600, color: 'text.secondary' }}>
                    {m.label}
                  </Typography>
                  {statsLoading ? (
                    <Skeleton width={56}
height={38} />
                  ) : (
                    <Typography sx={{ fontSize: 30, fontWeight: 900, lineHeight: 1.15, letterSpacing: '-.5px' }}>
                      {/* Sin dato (falló la carga) no se pinta un 0 que parezca real. */}
                      {m.value ?? (statsError ? '—' : 0)}
                    </Typography>
                  )}
                  <Typography variant="body2"
sx={{ fontSize: 11.5, color: 'text.disabled' }}>
                    {m.sub}
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Card elevation={0}
sx={cardSx}>
        <CardContent sx={{ p: '18px !important' }}>
          <Stack direction="row"
alignItems="center"
justifyContent="space-between"
mb={0.5}>
            <Typography sx={{ fontSize: 15, fontWeight: 800 }}>Quién trajo más gente</Typography>
            <Chip size="small"
label={`${referrerCount} referidores`}
sx={{ height: 22, fontSize: 11, fontWeight: 700 }} />
          </Stack>
          <Typography variant="body2"
sx={{ fontSize: 12.5, color: 'text.secondary', mb: 1.5 }}>
            Un cliente por fila. Las respuestas salen de lo que cada invitado contesta al bot de WhatsApp.
          </Typography>
          {statsLoading ? (
            <Skeleton height={120} />
          ) : statsError ? (
            <LoadError onRetry={onRetryStats}>No se pudieron cargar los resultados.</LoadError>
          ) : !referrerCount ? (
            <Typography variant="body2"
color="text.secondary">
              Nadie ha registrado números todavía.
            </Typography>
          ) : (
            <>
              <Box sx={{ overflowX: 'auto' }}>
                <Table
                  size="small"
                  sx={{
                    '& th': { textTransform: 'none', fontSize: 12, fontWeight: 700, color: 'text.secondary', whiteSpace: 'nowrap', py: 1 },
                    '& td': { fontSize: 13.5, py: 1.25, whiteSpace: 'nowrap' },
                  }}
                >
                  <TableHead>
                    <TableRow>
                      <TableCell>Referidor</TableCell>
                      <TableCell align="right">Números</TableCell>
                      <TableCell align="right">Rondas</TableCell>
                      <TableCell align="right">Compran aquí</TableCell>
                      <TableCell align="right">No compran</TableCell>
                      <TableCell align="right">Nuevos</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {referrers.visible.map((r, i) => {
                      const rank = referrers.offset + i + 1;
                      return (
                        <TableRow key={r.customerId}
hover>
                          <TableCell sx={{ whiteSpace: 'normal' }}>
                            <Stack direction="row"
spacing={1.25}
alignItems="center">
                              <Avatar
                                sx={{
                                  width: 32,
                                  height: 32,
                                  fontSize: 13,
                                  fontWeight: 800,
                                  bgcolor: rank === 1 ? 'primary.main' : alpha(theme.palette.text.primary, 0.08),
                                  color: rank === 1 ? 'primary.contrastText' : 'text.primary',
                                }}
                              >
                                {rank}
                              </Avatar>
                              <Box sx={{ minWidth: 0 }}>
                                <Typography sx={{ fontSize: 13.5, fontWeight: 700, lineHeight: 1.2, textTransform: 'capitalize' }}
noWrap>
                                  {r.name || 'Sin nombre'}
                                </Typography>
                                <Typography variant="body2"
sx={{ fontSize: 12, color: 'text.secondary' }}>
                                  {r.phone}
                                </Typography>
                              </Box>
                            </Stack>
                          </TableCell>
                          <TableCell align="right"
sx={{ fontWeight: 900, fontSize: '15px !important' }}>
                            {r.invites}
                          </TableCell>
                          <TableCell align="right">{r.rounds}</TableCell>
                          <TableCell align="right">
                            <Chip
                              size="small"
                              label={r.shopsYes}
                              sx={{ height: 22, minWidth: 34, fontWeight: 700, bgcolor: tint(theme, 'success', 0.12), color: toneText(theme, 'success') }}
                            />
                          </TableCell>
                          <TableCell align="right">
                            <Tooltip title={r.zips ? `${r.zips} dejaron su ZIP` : 'Sin ZIP todavía'}>
                              <Chip
                                size="small"
                                label={r.zips ? `${r.shopsNo} · ${r.zips} zip` : r.shopsNo}
                                sx={{ height: 22, minWidth: 34, fontWeight: 700, bgcolor: alpha(theme.palette.text.primary, 0.06) }}
                              />
                            </Tooltip>
                          </TableCell>
                          <TableCell align="right">{r.newCustomers}</TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </Box>
              <Pager count={referrerCount}
page={referrers.page}
onChange={referrers.setPage} />
            </>
          )}
        </CardContent>
      </Card>

      <Card elevation={0}
sx={cardSx}>
        <CardContent sx={{ p: '18px !important' }}>
          <Stack direction="row"
alignItems="center"
justifyContent="space-between"
mb={1.5}>
            <Typography sx={{ fontSize: 15, fontWeight: 800 }}>Cupones emitidos</Typography>
            {!rewardsLoading && !rewardsError && (
              <Chip
                size="small"
                label={couponCount >= REWARDS_LIMIT ? `Últimos ${REWARDS_LIMIT}` : couponCount}
                sx={{ height: 22, fontSize: 11, fontWeight: 700 }}
              />
            )}
          </Stack>
          {rewardsLoading ? (
            <Skeleton height={120} />
          ) : rewardsError ? (
            <LoadError onRetry={onRetryRewards}>No se pudieron cargar los cupones emitidos.</LoadError>
          ) : !couponCount ? (
            <Typography variant="body2"
color="text.secondary">
              Todavía nadie ganó el cupón en esta tienda.
            </Typography>
          ) : (
            <>
              <Box sx={{ overflowX: 'auto' }}>
                <Table
                  size="small"
                  sx={{
                    '& th': { textTransform: 'none', fontSize: 12, fontWeight: 700, color: 'text.secondary', py: 1 },
                    '& td': { fontSize: 13, py: 1.1 },
                  }}
                >
                  <TableHead>
                    <TableRow>
                      <TableCell>Código</TableCell>
                      <TableCell>Emitido → vence</TableCell>
                      <TableCell align="right">Estado</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {coupons.visible.map((r) => {
                      const state = rewardState(r);
                      const role = REWARD_STATE_ROLE[state];
                      return (
                        <TableRow key={r._id}
hover>
                          <TableCell sx={{ fontFamily: 'ui-monospace, Menlo, monospace', fontWeight: 800, letterSpacing: '.04em' }}>
                            {r.code}
                          </TableCell>
                          <TableCell sx={{ color: 'text.secondary', whiteSpace: 'nowrap' }}>
                            {shortDate(r.createdAt)} → {shortDate(r.expiresAt)}
                          </TableCell>
                          <TableCell align="right">
                            <Chip
                              size="small"
                              label={REWARD_STATE_LABEL[state]}
                              sx={{
                                height: 22,
                                fontSize: 11,
                                fontWeight: 700,
                                ...(role
                                  ? { bgcolor: tint(theme, role, 0.12), color: toneText(theme, role) }
                                  : { bgcolor: alpha(theme.palette.text.primary, 0.06), color: 'text.secondary' }),
                              }}
                            />
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </Box>
              <Pager count={couponCount}
page={coupons.page}
onChange={coupons.setPage} />
            </>
          )}
        </CardContent>
      </Card>
    </Stack>
  );
}
