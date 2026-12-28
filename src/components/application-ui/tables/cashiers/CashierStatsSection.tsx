'use client';

import PhoneIcon from '@mui/icons-material/Phone';
import {
  Box,
  Card,
  CardContent,
  Divider,
  Grid,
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
import type { CashierStatsResponse } from '@/services/cashier.service';
import { formatYmd } from '@/utils/ymd-range';
import { invalidRateColor, type PhoneAudit } from './cashier-helpers';

function Kpi({ label, value, note, color = 'text.primary' }: { label: string; value: number; note?: string; color?: string }) {
  return (
    <Card variant="outlined">
      <CardContent sx={{ py: 1.5, '&:last-child': { pb: 1.5 } }}>
        <Typography variant="caption"
color={color === 'text.primary' ? 'text.secondary' : color}
fontWeight={700}>
          {label}
        </Typography>
        <Typography variant="h5"
fontWeight={900}
color={color}>
          {value.toLocaleString('es')}
        </Typography>
        {note && (
          <Typography variant="caption"
color={color}>
            {note}
          </Typography>
        )}
      </CardContent>
    </Card>
  );
}

interface StatsProps {
  stats?: CashierStatsResponse;
  isLoading: boolean;
  isError: boolean;
}

/** Participaciones de la cajera en el rango: totales, día por día y referidos. */
export function CashierStatsSection({ stats, isLoading, isError }: StatsProps) {
  if (isLoading) {
    return (
      <Stack gap={1}
mb={2}>
        <LinearProgress />
        <Typography variant="caption"
color="text.secondary">
          Cargando estadísticas…
        </Typography>
      </Stack>
    );
  }
  if (isError || !stats) {
    return (
      <Typography variant="body2"
color="error"
mb={2}>
        No se pudieron cargar las estadísticas de la cajera.
      </Typography>
    );
  }

  const { total, newNumbers, existingNumbers } = stats.totals;
  const pctNew = total > 0 ? Math.round((newNumbers / total) * 100) : 0;

  return (
    <Stack gap={2}
mb={2}>
      <Grid container
spacing={2}>
        <Grid item
xs={12}
sm={4}>
          <Kpi label="TOTAL PARTICIPACIONES"
value={total} />
        </Grid>
        <Grid item
xs={12}
sm={4}>
          <Kpi label="NÚMEROS NUEVOS"
value={newNumbers}
note={`${pctNew}% del total`}
color="success.main" />
        </Grid>
        <Grid item
xs={12}
sm={4}>
          <Kpi label="EXISTENTES"
value={existingNumbers}
color="secondary.main" />
        </Grid>
      </Grid>

      {Boolean(stats.breakdown?.length) && (
        <Box>
          <Typography variant="subtitle2"
fontWeight={800}
gutterBottom>
            Desglose por día
          </Typography>
          <TableContainer component={Paper}
sx={{ borderRadius: 2 }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Fecha</TableCell>
                  <TableCell align="right">Total</TableCell>
                  <TableCell align="right">Nuevos</TableCell>
                  <TableCell align="right">Existentes</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {stats.breakdown.map((day) => (
                  <TableRow key={day.date}>
                    <TableCell>{formatYmd(day.date)}</TableCell>
                    <TableCell align="right">{day.total}</TableCell>
                    <TableCell align="right">{day.newNumbers}</TableCell>
                    <TableCell align="right">{day.existingNumbers}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>
      )}

      {Boolean(stats.referrals?.length) && (
        <Box>
          <Typography variant="subtitle2"
fontWeight={800}
gutterBottom>
            Teléfonos agregados por referidos
          </Typography>
          <Typography variant="body2"
color="text.secondary"
sx={{ mb: 1 }}>
            Vinculados al código de esta cajera. Se muestran los últimos 500 del rango.
          </Typography>
          <TableContainer component={Paper}
sx={{ borderRadius: 2 }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Teléfono</TableCell>
                  <TableCell>Código cajera</TableCell>
                  <TableCell>Fecha</TableCell>
                  <TableCell align="right">Puntos</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {stats.referrals.map((contact) => (
                  <TableRow key={contact.id}>
                    <TableCell>{contact.phone}</TableCell>
                    <TableCell>{contact.cashierCode}</TableCell>
                    <TableCell>{new Date(contact.date).toLocaleDateString('es')}</TableCell>
                    <TableCell align="right">{contact.points ? '+1' : 'Pendiente'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>
      )}
    </Stack>
  );
}

/** Validez de los teléfonos que registró la cajera en el rango. */
export function CashierPhoneAuditSection({ audit }: { audit: PhoneAudit }) {
  const rateColor = invalidRateColor(audit.invalidPercent);
  return (
    <>
      <Divider sx={{ my: 2 }} />
      <Stack gap={1.5}>
        <Stack direction="row"
alignItems="center"
gap={1}>
          <PhoneIcon fontSize="small" />
          <Typography variant="subtitle1"
fontWeight={800}>
            Validez de los teléfonos
          </Typography>
        </Stack>
        <Grid container
spacing={2}>
          <Grid item
xs={4}>
            <Kpi label="VÁLIDOS"
value={audit.validPhones}
color="success.main" />
          </Grid>
          <Grid item
xs={4}>
            <Kpi label="INVÁLIDOS"
value={audit.invalidPhones}
note={`${audit.invalidPercent}% del total`}
color="error.main" />
          </Grid>
          <Grid item
xs={4}>
            <Kpi label="SIN VALIDAR"
value={audit.unknownPhones} />
          </Grid>
        </Grid>
        <Stack gap={0.5}>
          <Stack direction="row"
justifyContent="space-between">
            <Typography variant="caption"
color="text.secondary">
              Tasa de números inválidos
            </Typography>
            <Typography variant="caption"
fontWeight={700}
color={`${rateColor}.main`}>
              {audit.invalidPercent}%
            </Typography>
          </Stack>
          <LinearProgress variant="determinate"
value={Math.min(100, audit.invalidPercent)}
color={rateColor} />
        </Stack>
      </Stack>
    </>
  );
}
