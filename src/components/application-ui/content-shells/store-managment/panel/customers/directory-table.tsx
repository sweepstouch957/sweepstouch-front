'use client';

import { formatPhone, type CustomerRow } from '@/components/application-ui/tables/customers/results';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  InputBase,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Typography,
  useTheme,
} from '@mui/material';
import { EmptyBlock, PanelCard, panelDivider } from '../../panel-kit';

type Props = {
  customers: CustomerRow[];
  /** Total de la búsqueda/filtro actual, para el paginador. */
  total: number;
  page: number;
  limit: number;
  search: string;
  /** Primera carga: todavía no hay filas que mostrar. */
  loading: boolean;
  /** Hay filas en pantalla y se está trayendo otra página o búsqueda. */
  refreshing: boolean;
  isError: boolean;
  /** Qué decir cuando no hay filas (depende de si se buscó o se filtró). */
  empty: { title: string; hint: string };
  onRetry: () => void;
  onSearchChange: (next: string) => void;
  onPageChange: (next: number) => void;
  onLimitChange: (next: number) => void;
  onToggleCampaigns: (customer: CustomerRow, next: boolean) => void;
};

const COLUMNS: { label: string; width: string }[] = [
  { label: 'Cliente', width: '30%' },
  { label: 'Teléfono', width: '22%' },
  { label: 'ZIP', width: '10%' },
  { label: 'Desde', width: '16%' },
  { label: 'Campañas', width: '22%' },
];

const fullName = (c: CustomerRow) => [c.firstName, c.lastName].filter(Boolean).join(' ').trim();

/** "12 mar 2025": corto y sin ambigüedad entre día y mes. */
const since = (iso?: string) => {
  const date = iso ? new Date(iso) : null;
  if (!date || Number.isNaN(date.getTime())) return '—';
  return date
    .toLocaleDateString('es-US', { day: 'numeric', month: 'short', year: 'numeric' })
    .replace(/\./g, '');
};

/** La tabla del directorio: buscador, filas con su interruptor de campañas y paginador. */
export default function DirectoryTable({
  customers,
  total,
  page,
  limit,
  search,
  loading,
  refreshing,
  isError,
  empty,
  onRetry,
  onSearchChange,
  onPageChange,
  onLimitChange,
  onToggleCampaigns,
}: Props) {
  const theme = useTheme();
  const line = `1px solid ${panelDivider(theme)}`;
  const showEmpty = !loading && !isError && customers.length === 0;

  return (
    <PanelCard aria-label="Directorio de clientes">
      <Box sx={{ px: 2, py: 1.5, borderBottom: line }}>
        <InputBase
          type="search"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Buscar por nombre o teléfono…"
          inputProps={{ 'aria-label': 'Buscar cliente' }}
          endAdornment={
            refreshing ? (
              <CircularProgress
                size={16}
                aria-label="Buscando"
              />
            ) : null
          }
          sx={{
            width: '100%',
            height: 40,
            px: 1.75,
            borderRadius: '12px',
            border: '1px solid',
            borderColor: 'divider',
            fontSize: 13.5,
            '&.Mui-focused': { borderColor: 'primary.main' },
          }}
        />
      </Box>

      {isError && (
        <Alert
          severity="error"
          sx={{ m: 2, fontSize: 13 }}
          action={
            <Button
              color="inherit"
              size="small"
              onClick={onRetry}
            >
              Reintentar
            </Button>
          }
        >
          No se pudieron cargar los clientes. Revisa la búsqueda o inténtalo de nuevo.
        </Alert>
      )}

      {loading ? (
        <Stack
          alignItems="center"
          sx={{ py: 5 }}
        >
          <CircularProgress
            size={28}
            aria-label="Cargando clientes"
          />
        </Stack>
      ) : (
        <TableContainer>
          <Table
            sx={{
              minWidth: 720,
              tableLayout: 'fixed',
              '& .MuiTableCell-root': { px: 2.25, py: 1, fontSize: 13.5, borderBottom: line },
              '& .MuiTableCell-head': {
                py: 1.1,
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                color: 'text.secondary',
                bgcolor: 'action.hover',
              },
              '& tbody tr:last-child .MuiTableCell-root': { borderBottom: 0 },
            }}
          >
            <TableHead>
              <TableRow>
                {COLUMNS.map((col) => (
                  <TableCell
                    key={col.label}
                    scope="col"
                    sx={{ width: col.width }}
                  >
                    {col.label}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {customers.map((c) => {
                const receives = c.active !== false;
                const name = fullName(c);
                return (
                  <TableRow key={c._id ?? c.phoneNumber}>
                    <TableCell
                      component="th"
                      scope="row"
                    >
                      <Typography
                        sx={{
                          fontSize: 13.5,
                          fontWeight: 700,
                          color: name ? 'text.primary' : 'text.secondary',
                        }}
                        noWrap
                      >
                        {name || 'Sin nombre'}
                      </Typography>
                      {c.email && (
                        <Typography
                          sx={{ fontSize: 12, color: 'text.secondary' }}
                          noWrap
                        >
                          {c.email}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell sx={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                      {formatPhone(c.phoneNumber)}
                    </TableCell>
                    <TableCell>{c.zipCode || '—'}</TableCell>
                    <TableCell sx={{ color: 'text.secondary', whiteSpace: 'nowrap' }}>
                      {since(c.createdAt)}
                    </TableCell>
                    <TableCell>
                      <Stack
                        component="label"
                        direction="row"
                        alignItems="center"
                        gap={0.75}
                        sx={{ cursor: 'pointer', width: 'fit-content' }}
                      >
                        <Switch
                          size="small"
                          color="success"
                          checked={receives}
                          onChange={(e) => onToggleCampaigns(c, e.target.checked)}
                          inputProps={{
                            'aria-label': `Campañas de ${formatPhone(c.phoneNumber)}`,
                          }}
                        />
                        <Typography
                          component="span"
                          sx={{
                            fontSize: 13,
                            fontWeight: 600,
                            color: receives ? 'text.primary' : 'text.secondary',
                          }}
                        >
                          {receives ? 'Recibe' : 'No recibe'}
                        </Typography>
                      </Stack>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {showEmpty && (
        <EmptyBlock
          title={empty.title}
          hint={empty.hint}
        />
      )}

      {!loading && total > 0 && (
        <TablePagination
          component="div"
          count={total}
          page={Math.max(0, page - 1)}
          onPageChange={(_, next) => onPageChange(next + 1)}
          rowsPerPage={limit}
          onRowsPerPageChange={(e) => onLimitChange(parseInt(e.target.value, 10))}
          rowsPerPageOptions={[10, 25, 50, 100]}
          labelRowsPerPage="Filas:"
          labelDisplayedRows={({ from, to, count }) =>
            `${from}–${to} de ${count !== -1 ? count.toLocaleString('es-US') : `más de ${to}`}`
          }
          sx={{
            borderTop: line,
            '& .MuiTablePagination-toolbar': { minHeight: 44 },
            '& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows': {
              fontSize: 12.5,
            },
          }}
        />
      )}

      <Typography
        sx={{
          px: 2.25,
          py: 1.25,
          fontSize: 12.5,
          color: 'text.secondary',
          bgcolor: 'action.hover',
          borderTop: line,
        }}
      >
        El interruptor apaga las campañas de ese número en todas las tiendas donde está registrado,
        no sólo en esta, y guarda el motivo sin borrar notas anteriores.
      </Typography>
    </PanelCard>
  );
}
