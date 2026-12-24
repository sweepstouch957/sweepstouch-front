'use client';

import DownloadRounded from '@mui/icons-material/DownloadRounded';
import {
  Avatar,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import type { ReactNode } from 'react';
import { formatPoints } from '@/components/application-ui/tables/cashiers/cashier-helpers';
import { useExportCashierNumbers } from '@/components/application-ui/tables/cashiers/use-cashier-numbers-export';
import { formatPhone } from '@/components/lists-analytics/people';
import { useCashierStats } from '@/hooks/fetching/cashiers/useCashiers';
import type { CashierRankingItem, CashierStatsResponse } from '@/services/cashier.service';
import { formatYmd } from '@/utils/ymd-range';
import { kitButton, StatRow, StatTile } from '../../panel-kit';
import { CashierPrizes } from './CashierPrizes';
import { formatPeriod } from './period';
import { kitHintSx, kitTableSx, kitTitleSx } from './table-kit';
import { validPercent } from './use-team';

interface Props {
  cashier: CashierRankingItem;
  /** Puesto en el ranking del período, si se conoce. */
  rank?: number;
  /** Período de la sección, días locales 'YYYY-MM-DD'. */
  startDate: string;
  endDate: string;
  storeId?: string;
  onClose: () => void;
}

// ponytail: host de las fotos de perfil fijo, igual que antes; pasarlo a config cuando exista una.
const PROFILE_IMAGE_BASE = 'https://api2.sweepstouch.com/uploads/';

const count = (value: number) => value.toLocaleString('es');
const tableBoxSx = { border: '1px solid', borderColor: 'divider', borderRadius: '12px' } as const;

function Block({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <Box component="section">
      <Typography
        component="h3"
        sx={kitTitleSx}
      >
        {title}
      </Typography>
      {hint && <Typography sx={kitHintSx}>{hint}</Typography>}
      <Box sx={{ mt: 1 }}>{children}</Box>
    </Box>
  );
}

function DayByDay({ days }: { days: NonNullable<CashierStatsResponse['breakdown']> }) {
  return (
    <TableContainer sx={tableBoxSx}>
      <Table sx={kitTableSx}>
        <TableHead>
          <TableRow>
            <TableCell>Día</TableCell>
            <TableCell align="right">Registros</TableCell>
            <TableCell align="right">Nuevos</TableCell>
            <TableCell align="right">Ya estaban</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {days.map((day) => (
            <TableRow key={day.date}>
              <TableCell>{formatYmd(day.date, 'EEE d MMM')}</TableCell>
              <TableCell
                align="right"
                sx={{ fontWeight: 700 }}
              >
                {count(day.total)}
              </TableCell>
              <TableCell align="right">{count(day.newNumbers)}</TableCell>
              <TableCell align="right">{count(day.existingNumbers)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

function Referrals({ contacts }: { contacts: NonNullable<CashierStatsResponse['referrals']> }) {
  return (
    <TableContainer sx={{ ...tableBoxSx, maxHeight: 280 }}>
      <Table
        stickyHeader
        sx={kitTableSx}
      >
        <TableHead>
          <TableRow>
            <TableCell>Teléfono</TableCell>
            <TableCell>Código de la cajera</TableCell>
            <TableCell>Día</TableCell>
            <TableCell align="right">Puntos</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {contacts.map((contact) => (
            <TableRow key={contact.id}>
              <TableCell sx={{ fontWeight: 600 }}>{formatPhone(contact.phone)}</TableCell>
              <TableCell>{contact.cashierCode}</TableCell>
              <TableCell>{new Date(contact.date).toLocaleDateString('es')}</TableCell>
              <TableCell align="right">{contact.points ? '+1' : 'Pendiente'}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

/**
 * Detalle de una cajera en el período de la sección. Se monta sólo mientras está
 * abierto, así que cerrado no consulta ni refresca nada.
 */
export function CashierDetailDialog({ cashier, rank, startDate, endDate, storeId, onClose }: Props) {
  const stats = useCashierStats(cashier.cashierId, { startDate, endDate, storeId });
  const exportNumbers = useExportCashierNumbers();

  const user = stats.data?.user;
  const name = cashier.name?.trim() || user?.name || 'Sin nombre';
  const audit = cashier.phoneAudit;
  const totals = stats.data?.totals;
  const valid = validPercent(audit);
  const facts = [
    cashier.phoneNumber && formatPhone(cashier.phoneNumber),
    cashier.email || user?.email,
    `Código ${cashier.accessCode || user?.accessCode || '—'}`,
    !cashier.active && 'Inactiva',
  ].filter(Boolean);

  return (
    <Dialog
      open
      onClose={onClose}
      maxWidth="md"
      fullWidth
    >
      <DialogTitle
        component="div"
        sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 1.75 }}
      >
        <Avatar
          sx={{ width: 40, height: 40, bgcolor: 'primary.main', fontSize: 16, fontWeight: 700 }}
          src={user?.profileImage ? `${PROFILE_IMAGE_BASE}${user.profileImage}` : undefined}
        >
          {name[0]?.toUpperCase() ?? 'C'}
        </Avatar>
        <Box sx={{ minWidth: 0 }}>
          <Typography
            component="h2"
            sx={{ m: 0, fontSize: 15, fontWeight: 700, lineHeight: 1.3 }}
          >
            {name}
          </Typography>
          <Typography sx={kitHintSx}>{facts.join(' · ')}</Typography>
        </Box>
      </DialogTitle>

      <DialogContent dividers>
        <Stack gap={2.5}>
          <Block
            title="Su período"
            hint={`${formatPeriod({ start: startDate, end: endDate })}${rank ? ` · puesto ${rank} del ranking` : ''}`}
          >
            {stats.isError ? (
              <Typography
                role="alert"
                sx={{ fontSize: 13, color: 'error.main' }}
              >
                No se pudieron cargar los números de esta cajera.
              </Typography>
            ) : (
              <StatRow min={130}>
                <StatTile
                  label="Registros"
                  value={totals ? count(totals.total) : '—'}
                  hint="En el período"
                />
                <StatTile
                  label="Números nuevos"
                  value={totals ? count(totals.newNumbers) : '—'}
                  hint={
                    totals && totals.total > 0
                      ? `${Math.round((totals.newNumbers / totals.total) * 100)}% de sus registros`
                      : 'No estaban en la base'
                  }
                />
                <StatTile
                  label="Ya estaban"
                  value={totals ? count(totals.existingNumbers) : '—'}
                  hint="Ya eran clientes"
                />
                <StatTile
                  label="Puntos"
                  value={formatPoints(cashier.totalPoints)}
                  hint={`${formatPoints(cashier.referralPoints ?? 0)} por referidos (${count(cashier.referralNumbers ?? 0)} números)`}
                />
              </StatRow>
            )}
          </Block>

          {Boolean(stats.data?.breakdown?.length) && (
            <Block title="Día por día">
              <DayByDay days={stats.data?.breakdown ?? []} />
            </Block>
          )}

          {audit && audit.totalRegistered > 0 && (
            <Block
              title="Calidad de sus números"
              hint="Un número inválido no puede recibir mensajes."
            >
              <StatRow min={130}>
                <StatTile
                  label="Válidos"
                  value={count(audit.validPhones)}
                  hint={valid === null ? 'Aún sin revisar' : `${valid}% de los revisados`}
                />
                <StatTile
                  label="Inválidos"
                  value={count(audit.invalidPhones)}
                  hint={`${audit.invalidPercent}% de sus registros`}
                  tone={audit.invalidPhones > 0 ? 'error' : 'neutral'}
                />
                <StatTile
                  label="Sin revisar"
                  value={count(audit.unknownPhones)}
                  hint="Todavía no se comprobaron"
                />
              </StatRow>
            </Block>
          )}

          {Boolean(stats.data?.referrals?.length) && (
            <Block
              title="Números que llegaron por referidos"
              hint="Entraron con el código de esta cajera. Se muestran los últimos 500 del período."
            >
              <Referrals contacts={stats.data?.referrals ?? []} />
            </Block>
          )}

          <Block
            title="Premios"
            hint="Gana un premio cada vez que completa la meta de números nuevos."
          >
            <CashierPrizes
              cashierId={cashier.cashierId}
              cashierName={name}
              storeId={storeId}
            />
          </Block>
        </Stack>
      </DialogContent>

      <DialogActions sx={{ justifyContent: 'space-between', px: 3, py: 1.5 }}>
        <Button
          sx={kitButton.outline}
          startIcon={exportNumbers.isPending ? <CircularProgress size={16} /> : <DownloadRounded sx={{ fontSize: 18 }} />}
          disabled={exportNumbers.isPending}
          onClick={() =>
            exportNumbers.mutate({ cashierId: cashier.cashierId, cashierName: cashier.name, startDate, endDate, storeId })
          }
        >
          {exportNumbers.isPending ? 'Exportando…' : 'Exportar sus números (CSV)'}
        </Button>
        <Button
          sx={kitButton.outline}
          onClick={onClose}
        >
          Cerrar
        </Button>
      </DialogActions>
    </Dialog>
  );
}
