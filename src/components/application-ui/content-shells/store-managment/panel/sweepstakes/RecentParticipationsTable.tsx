'use client';

import {
  alpha,
  Card,
  CardContent,
  Chip,
  Divider,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  useTheme,
} from '@mui/material';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { METHOD_ICONS, methodColors, methodLabel, type RecentParticipation } from './constants';

interface Props {
  rows: RecentParticipation[];
  /** Participantes del período; la tabla sólo trae los últimos. */
  total: number;
  loading: boolean;
}

const COLUMNS = ['#', 'Teléfono', 'Método', 'Tipo', 'Fecha'];

export default function RecentParticipationsTable({ rows, total, loading }: Props) {
  const theme = useTheme();
  const colors = methodColors(theme);

  return (
    <Card variant="outlined"
sx={{ borderRadius: 3 }}>
      <CardContent sx={{ pb: 0 }}>
        <Stack direction="row"
alignItems="center"
justifyContent="space-between"
mb={2}
gap={1}>
          <Typography variant="subtitle1"
fontWeight={700}>
            Últimas participaciones
          </Typography>
          <Chip
            size="small"
            color="primary"
            label={
              total > rows.length
                ? `Últimas ${rows.length} de ${total.toLocaleString('es')}`
                : `${total.toLocaleString('es')} en total`
            }
          />
        </Stack>
      </CardContent>
      <Divider />
      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ bgcolor: (t) => (t.palette.mode === 'dark' ? 'neutral.800' : 'grey.50') }}>
              {COLUMNS.map((c) => (
                <TableCell key={c}
sx={{ fontWeight: 700 }}>
                  {c}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {loading
              ? Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    {COLUMNS.map((c) => (
                      <TableCell key={c}>
                        <Skeleton />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              : rows.map((p, i) => {
                  const color = (p.method && colors[p.method]) || theme.palette.text.disabled;
                  return (
                    <TableRow key={p.id || i}
hover>
                      <TableCell>
                        <Typography variant="body2"
color="text.secondary"
sx={{ fontSize: 12 }}>
                          {p.participantNumber ?? '—'}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2"
fontFamily="monospace">
                          {p.customer?.phone || p.customerId?.slice(-8) || '—'}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          icon={p.method ? METHOD_ICONS[p.method] : undefined}
                          label={methodLabel(p.method)}
                          sx={{ bgcolor: alpha(color, 0.12), color, fontWeight: 600, fontSize: '0.7rem' }}
                        />
                      </TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={p.isNewUser ? 'Nuevo' : 'Existente'}
                          color={p.isNewUser ? 'success' : 'default'}
                          variant="outlined"
                          sx={{ fontSize: '0.68rem', fontWeight: 600 }}
                        />
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2"
color="text.secondary"
sx={{ fontSize: 12 }}>
                          {p.registeredAt
                            ? format(new Date(p.registeredAt), 'dd MMM, HH:mm', { locale: es })
                            : '—'}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  );
                })}
            {!loading && rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={COLUMNS.length}
align="center"
sx={{ py: 4 }}>
                  <Typography color="text.secondary">No hay participaciones en este período</Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Card>
  );
}
