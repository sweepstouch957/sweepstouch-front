import {
  SearchTwoTone,
  PictureAsPdf,
  GroupsRounded,
  CheckCircleRounded,
  BlockRounded,
} from '@mui/icons-material';
import {
  Alert, Avatar, Box, Card, Chip, Divider, InputAdornment, Stack, Switch, Table,
  TableBody, TableCell, TableContainer, TableHead, TablePagination, TableRow, TextField,
  Tooltip, Typography, Button,
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import dayjs from 'dayjs';
import React from 'react';
import type { Customer as ModelCustomer } from '@/models/customer';
import type { Customer as ServiceCustomer } from '@/services/customerService';

export type CustomerRow = Partial<ModelCustomer & ServiceCustomer> & {
  _id?: string;          // puede venir opcional en el service
  phoneNumber?: string;  // idem
  countryCode?: string;
};

/**
 * Teléfono para mostrar. En la base conviven "+15551234567", "15551234567" y "5551234567"
 * (10 dígitos tras "Arreglar formato"): pegarle un "+" a secas daba "+5551234567".
 */
export function formatPhone(raw?: string): string {
  const value = String(raw ?? '').trim();
  if (!value) return '—';
  if (value.startsWith('+')) return value;
  const digits = value.replace(/\D/g, '');
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith('1')) return `+${digits}`;
  return value;
}

interface ResultsProps {
  exporting?: boolean;
  onExportPdf?: () => void;
  customers: CustomerRow[];
  total: number;
  page: number;
  limit: number;
  isLoading: boolean;
  /** La consulta falló: se avisa dentro de la tabla, sin quitar el buscador. */
  isError?: boolean;
  onRetry?: () => void;
  search: string;
  onSearchChange: (s: string) => void;
  onPageChange: (p: number) => void;
  onLimitChange: (l: number) => void;
  stats?: {
    total: number;
    active: number;
    inactive: number;
  };
  /** Activa/inactiva un cliente desde la fila (switch en la columna Estado). */
  onToggleActive?: (customer: CustomerRow, next: boolean) => void;
}

function StatCard({
  label, value, total, icon, from, to,
}: {
  label: string;
  /** null = no se pudo cargar: se muestra "—" en vez de un 0 que parece dato. */
  value: number | null;
  total: number;
  icon: React.ReactNode;
  from: string;
  to: string;
}) {
  const theme = useTheme();
  const pct = value !== null && total > 0 ? Math.round((value / total) * 100) : null;
  return (
    <Card
      sx={{
        position: 'relative',
        overflow: 'hidden',
        p: { xs: 2, sm: 2.5 },
        color: 'common.white',
        background: `linear-gradient(135deg, ${from} 0%, ${to} 100%)`,
        transition: 'transform .2s ease',
        '&:hover': { transform: 'translateY(-3px)' },
      }}
    >
      <Box display="flex"
justifyContent="space-between"
alignItems="flex-start">
        <Box>
          <Typography variant="overline"
sx={{ opacity: 0.8, fontWeight: 700, letterSpacing: 1 }}>
            {label}
          </Typography>
          <Typography variant="h3"
fontWeight={800}
lineHeight={1.1}>
            {value === null ? '—' : value.toLocaleString()}
          </Typography>
        </Box>
        <Avatar
          sx={{
            bgcolor: alpha(theme.palette.common.white, 0.18),
            color: 'common.white',
            width: 44,
            height: 44,
            backdropFilter: 'blur(4px)',
          }}
        >
          {icon}
        </Avatar>
      </Box>
      {pct !== null && (
        <Typography variant="caption"
sx={{ opacity: 0.85, fontWeight: 600 }}>
          {pct}% del total
        </Typography>
      )}
    </Card>
  );
}

export default function Results(props: ResultsProps) {
  const {
    customers, total, page, limit, isLoading,
    search, onSearchChange, onPageChange, onLimitChange,
    onExportPdf, exporting, stats,
    onToggleActive, isError, onRetry,
  } = props;

  const theme = useTheme();
  const totalCount = stats?.total || 0;
  // Sin stats (la consulta falló) los KPIs no inventan ceros.
  const kpi = (n?: number) => (stats ? n || 0 : null);

  return (
    <Box>
      {/* KPIs */}
      <Box
        display="grid"
        gridTemplateColumns={{ xs: '1fr', sm: 'repeat(3, 1fr)' }}
        gap={{ xs: 1.5, sm: 2 }}
        mb={3}
      >
        <StatCard
          label="Total Clientes"
          value={kpi(stats?.total)}
          total={totalCount}
          icon={<GroupsRounded />}
          from={theme.palette.grey[900]}
          to={theme.palette.grey[700]}
        />
        <StatCard
          label="Activos"
          value={kpi(stats?.active)}
          total={totalCount}
          icon={<CheckCircleRounded />}
          from={theme.palette.success.dark}
          to={theme.palette.success.main}
        />
        <StatCard
          label="Inactivos"
          value={kpi(stats?.inactive)}
          total={totalCount}
          icon={<BlockRounded />}
          from={theme.palette.error.dark}
          to={theme.palette.error.main}
        />
      </Box>

      <Card>
        {/* Toolbar */}
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          alignItems={{ xs: 'stretch', md: 'center' }}
          gap={1.5}
          p={2}
        >
          <Typography variant="h5"
fontWeight={700}
sx={{ flex: 1 }}>
            Directorio
          </Typography>
          <TextField
            size="small"
            placeholder="Buscar cliente..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            sx={{ width: { xs: '100%', md: 300 } }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchTwoTone fontSize="small" />
                </InputAdornment>
              ),
            }}
          />
          {onExportPdf && (
            <Button
              size="small"
              startIcon={<PictureAsPdf />}
              variant="outlined"
              onClick={onExportPdf}
              disabled={exporting}
              sx={{ borderRadius: 2, px: 2, whiteSpace: 'nowrap', textTransform: 'none', fontWeight: 600 }}
            >
              {exporting ? 'Generando…' : 'Exportar PDF'}
            </Button>
          )}
        </Stack>
        <Divider />

        <TableContainer>
          <Table sx={{ minWidth: 640 }}>
            <TableHead>
              <TableRow sx={{ '& th': { fontWeight: 700, whiteSpace: 'nowrap', bgcolor: (t) => alpha(t.palette.text.primary, 0.02) } }}>
                <TableCell>Cliente</TableCell>
                <TableCell>Teléfono</TableCell>
                <TableCell>ZIP</TableCell>
                <TableCell>Estado</TableCell>
                <TableCell>Creado</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {customers.map((c) => {
                const isActive = (c as any).active !== false;
                return (
                  <TableRow
                    key={c._id}
                    hover
                    sx={{ '&:last-child td': { border: 0 } }}
                  >
                    <TableCell>
                      <Box display="flex"
alignItems="center"
gap={1.5}>
                        <Avatar sx={{ width: 34, height: 34, fontSize: 15, fontWeight: 700 }}>
                          {(c.firstName || '?')[0]?.toUpperCase()}
                        </Avatar>
                        <Box minWidth={0}>
                          <Typography variant="body1"
fontWeight={600}
noWrap>
                            {[c.firstName, (c as any).lastName].filter(Boolean).join(' ') || '—'}
                          </Typography>
                          {c.email && (
                            <Typography variant="caption"
color="text.secondary"
noWrap
display="block">
                              {c.email}
                            </Typography>
                          )}
                        </Box>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2"
whiteSpace="nowrap">{formatPhone(c.phoneNumber)}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">{(c as any).zipCode || '—'}</Typography>
                    </TableCell>
                    <TableCell>
                      <Stack direction="row"
alignItems="center"
gap={0.5}>
                        <Chip
                          size="small"
                          label={isActive ? 'Activo' : 'Inactivo'}
                          color={isActive ? 'success' : 'default'}
                          variant={isActive ? 'filled' : 'outlined'}
                          sx={{ fontWeight: 600 }}
                        />
                        {onToggleActive && (
                          <Tooltip
                            title={
                              isActive
                                ? 'Inactivar: deja de recibir campañas en todas sus tiendas'
                                : 'Activar en todas sus tiendas'
                            }
                          >
                            <Switch
                              size="small"
                              checked={isActive}
                              color="success"
                              onChange={(e) => onToggleActive(c, e.target.checked)}
                              inputProps={{ 'aria-label': isActive ? 'Inactivar cliente' : 'Activar cliente' }}
                            />
                          </Tooltip>
                        )}
                      </Stack>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2"
whiteSpace="nowrap">
                        {c.createdAt ? dayjs(c.createdAt).format('DD/MM/YYYY') : '—'}
                      </Typography>
                    </TableCell>
                  </TableRow>
                );
              })}
              {isError && (
                <TableRow>
                  <TableCell colSpan={5}>
                    <Alert
                      severity="error"
                      action={
                        onRetry && (
                          <Button color="inherit"
size="small"
onClick={onRetry}>
                            Reintentar
                          </Button>
                        )
                      }
                    >
                      No se pudieron cargar los clientes. Revisa la búsqueda o inténtalo de nuevo.
                    </Alert>
                  </TableCell>
                </TableRow>
              )}
              {customers.length === 0 && !isLoading && !isError && (
                <TableRow>
                  <TableCell colSpan={5}>
                    <Box p={4}
textAlign="center">
                      <Typography variant="body2"
color="text.secondary">
                        No se encontraron clientes
                      </Typography>
                    </Box>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
        <Divider />
        <TablePagination
          component="div"
          count={total}
          page={Math.max(0, (page || 1) - 1)}
          onPageChange={(_, p) => onPageChange(p + 1)}
          rowsPerPage={limit}
          onRowsPerPageChange={(e) => onLimitChange(parseInt(e.target.value, 10))}
          rowsPerPageOptions={[10, 25, 50, 100]}
          labelRowsPerPage="Filas:"
          labelDisplayedRows={({ from, to, count }) =>
            `${from}–${to} de ${count !== -1 ? count.toLocaleString() : `más de ${to}`}`
          }
        />
      </Card>
    </Box>
  );
}
