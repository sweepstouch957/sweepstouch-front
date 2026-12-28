import { ChevronRightRounded, SearchRounded, StorefrontOutlined } from '@mui/icons-material';
import {
  alpha,
  Box,
  Button,
  Chip,
  InputAdornment,
  MenuItem,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { EmptyBlock, PanelCard, StatusPill } from '../store-managment/panel-kit';
import DateRangeFilter from './date-range-filter';
import { AREAS, Deal, money, status, STEPS, total } from './model';

type Props = {
  deals: Deal[];
  allDeals: Deal[];
  areaCounts?: Record<string, number>;
  view: string;
  area: string;
  query: string;
  filter: string;
  from: string;
  to: string;
  totalCount: number;
  onDates: (from: string, to: string) => void;
  onArea: (value: string) => void;
  onQuery: (value: string) => void;
  onFilter: (value: string) => void;
  onSelect: (deal: Deal) => void;
};
const created = (deal: Deal) =>
  new Date(`${deal.created}T12:00:00`).toLocaleDateString('es', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

export default function SalesTable({
  deals,
  allDeals,
  areaCounts,
  view,
  area,
  query,
  filter,
  from,
  to,
  totalCount,
  onDates,
  onArea,
  onQuery,
  onFilter,
  onSelect,
}: Props) {
  const rows =
    view === 'Historial'
      ? deals.flatMap((deal) => [
          ...deal.history.map((event, index) => ({ deal, event, key: `${deal.id}-${index}` })),
          ...deal.visits.map((visit) => ({
            deal,
            event: `${visit.type} · ${visit.who} — ${visit.notes}`,
            key: visit.id,
          })),
          ...(deal.signedFile
            ? [{ deal, event: `Contrato firmado: ${deal.signedFile}`, key: `file-${deal.id}` }]
            : []),
          ...(deal.invoice
            ? [{ deal, event: `Factura ${deal.billing.number}`, key: `invoice-${deal.id}` }]
            : []),
        ])
      : deals
          .filter(
            (deal) =>
              view !== 'Directorio' ||
              (deal.name.trim() &&
                !deals
                  .slice(0, deals.indexOf(deal))
                  .some(
                    (other) => other.name.trim().toLowerCase() === deal.name.trim().toLowerCase()
                  ))
          )
          .map((deal) => ({ deal, event: '', key: deal.id }));
  const title = view === 'Historial' ? 'Historial' : view;
  return (
    <PanelCard>
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        gap={1.5}
        alignItems={{ xs: 'stretch', md: 'center' }}
        sx={{ px: { xs: 2, md: 2.6 }, py: 2.2 }}
      >
        <Stack
          direction="row"
          gap={0.75}
          alignItems="center"
          sx={{ mr: 'auto' }}
        >
          <Typography
            component="h2"
            variant="h4"
          >
            {title}
          </Typography>
          <Chip
            size="small"
            label={totalCount}
          />
        </Stack>
        <TextField
          placeholder="Buscar tienda o número"
          size="small"
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          inputProps={{ 'aria-label': 'Buscar tienda o número', maxLength: 100 }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchRounded fontSize="small" />
              </InputAdornment>
            ),
          }}
          sx={{ width: { xs: '100%', md: 260 } }}
        />
        {view === 'Cotizaciones' && (
          <TextField
            select
            size="small"
            value={area}
            onChange={(e) => onArea(e.target.value)}
            inputProps={{ 'aria-label': 'Filtrar por área' }}
            sx={{ minWidth: 185 }}
          >
            {AREAS.map((a) => (
              <MenuItem
                key={a}
                value={a}
              >
                {a === 'Todos' ? 'Todas las áreas' : a} (
                {areaCounts
                  ? a === 'Todos'
                    ? Object.values(areaCounts).reduce((sum, v) => sum + v, 0)
                    : areaCounts[a] || 0
                  : allDeals.filter(
                      (d) =>
                        a === 'Todos' ||
                        (a === 'Gestión continua' ? d.step === 7 : STEPS[d.step] === a)
                    ).length}
                )
              </MenuItem>
            ))}
          </TextField>
        )}
      </Stack>
      <Box sx={{ px: { xs: 2, md: 2.6 }, pb: 2 }}>
        <DateRangeFilter
          from={from}
          to={to}
          onChange={onDates}
        />
      </Box>
      {filter !== 'Todos' && (
        <Box sx={{ px: 2.6, pb: 1.2 }}>
          <Chip
            size="small"
            label={filter}
            onDelete={() => onFilter('Todos')}
          />
        </Box>
      )}
      <TableContainer>
        <Table
          aria-label={title}
          sx={{ minWidth: 760 }}
        >
          <TableHead>
            <TableRow>
              {[
                'Tienda',
                'Cotización',
                view === 'Directorio' ? 'Contacto' : view === 'Historial' ? 'Acción' : 'Estado',
                view === 'Directorio' ? 'Teléfono' : 'Área',
                'Fecha',
                'Total',
                '',
              ].map((heading, index) => (
                <TableCell
                  key={heading || 'Abrir expediente'}
                  align={index === 5 ? 'right' : 'left'}
                  sx={{ py: 1.2 }}
                >
                  {heading}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map(({ deal: d, event, key }, index) => (
              <TableRow
                key={key}
                hover
                onClick={() => onSelect(d)}
                sx={{ cursor: 'pointer', '&:last-child td': { borderBottom: 0 } }}
              >
                <TableCell sx={{ py: 1.6 }}>
                  <Button
                    color="inherit"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelect(d);
                    }}
                    sx={{ p: 0, textAlign: 'left', justifyContent: 'flex-start', gap: 1.1 }}
                  >
                    <Box
                      sx={{
                        display: 'grid',
                        placeItems: 'center',
                        width: 38,
                        height: 38,
                        flexShrink: 0,
                        borderRadius: 1.25,
                        color: index % 2 ? 'info.main' : 'primary.main',
                        bgcolor: (theme) =>
                          alpha(theme.palette[index % 2 ? 'info' : 'primary'].main, 0.12),
                      }}
                    >
                      <StorefrontOutlined fontSize="small" />
                    </Box>
                    <Typography variant="subtitle2">{d.name || 'Sin nombre'}</Typography>
                  </Button>
                </TableCell>
                <TableCell>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                  >
                    {d.number}
                  </Typography>
                </TableCell>
                <TableCell>
                  {view === 'Directorio' ? (
                    d.contacts[0]?.name || 'Por definir'
                  ) : view === 'Historial' ? (
                    <Typography variant="body2">{event}</Typography>
                  ) : (
                    <StatusPill
                      label={status(d)}
                      tone={d.step >= 3 ? 'success' : d.step === 1 ? 'warning' : 'info'}
                    />
                  )}
                </TableCell>
                <TableCell>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                  >
                    {view === 'Directorio'
                      ? d.contacts[0]?.phone || 'Por definir'
                      : STEPS[d.step] || 'Gestión continua'}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ whiteSpace: 'nowrap' }}
                  >
                    {created(d)}
                  </Typography>
                </TableCell>
                <TableCell align="right">
                  <Typography
                    variant="subtitle2"
                    sx={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}
                  >
                    {money(total(d))}
                  </Typography>
                </TableCell>
                <TableCell sx={{ width: 20 }}>
                  <ChevronRightRounded
                    fontSize="small"
                    sx={{ color: 'text.secondary' }}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      {!rows.length && (
        <EmptyBlock
          title="Sin resultados"
          hint="Cambia los filtros o crea una nueva cotización."
        />
      )}
    </PanelCard>
  );
}
