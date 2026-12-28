'use client';

import {
  EmptyBlock,
  PanelCard,
  panelDivider,
  Segmented,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { tableSx } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import type { Brand } from '@/services/brand.service';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  InputBase,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  type Theme,
} from '@mui/material';
import { BrandCard, BrandRow } from './BrandRows';
import { STATUS_OPTIONS, type BrandList, type StatusFilter } from './use-brand-list';

const line = (theme: Theme) => `1px solid ${panelDivider(theme)}`;

const brandKey = (brand: Brand) => brand.id || brand._id;

/** Qué decir cuando no hay filas: no es lo mismo no encontrar que no tener. */
function emptyMessage(search: string, status: StatusFilter): { title: string; hint: string } {
  if (search.trim())
    return {
      title: 'Ninguna marca coincide con esa búsqueda',
      hint: 'Prueba con menos letras o revisa cómo está escrito el nombre.',
    };
  if (status !== 'all')
    return {
      title: 'No hay marcas en este grupo',
      hint: 'Toca «Todas» para ver la lista completa.',
    };
  return {
    title: 'Todavía no hay marcas',
    hint: 'Usa «Nueva marca» para crear la primera.',
  };
}

type Props = {
  list: BrandList;
  onEdit: (brand: Brand) => void;
};

/** La tarjeta de la lista: buscador y filtro en una fila, las marcas y el paginador. */
export default function BrandsTable({ list, onEdit }: Props) {
  const showRows = !list.isLoading && !list.failed;

  return (
    <PanelCard aria-label="Lista de marcas">
      <Box
        sx={{
          px: 2,
          py: 1.5,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 1.25,
          borderBottom: line,
        }}
      >
        <InputBase
          type="search"
          value={list.search}
          onChange={(e) => list.setSearch(e.target.value)}
          placeholder="Buscar marca por nombre…"
          inputProps={{ 'aria-label': 'Buscar marca' }}
          sx={{
            flex: '1 1 220px',
            height: 40,
            px: 1.75,
            borderRadius: '12px',
            border: '1px solid',
            borderColor: 'divider',
            fontSize: 13.5,
            '&.Mui-focused': { borderColor: 'primary.main' },
          }}
        />
        <Segmented<StatusFilter>
          ariaLabel="Qué marcas mostrar"
          value={list.status}
          onChange={list.setStatus}
          options={STATUS_OPTIONS}
        />
      </Box>

      {list.isLoading && (
        <Stack
          alignItems="center"
          sx={{ py: 5 }}
        >
          <CircularProgress
            size={28}
            aria-label="Cargando marcas"
          />
        </Stack>
      )}

      {list.failed && (
        <Alert
          severity="error"
          sx={{ m: 2, fontSize: 13 }}
          action={
            <Button
              color="inherit"
              size="small"
              onClick={list.retry}
            >
              Reintentar
            </Button>
          }
        >
          No se pudieron cargar las marcas. Inténtalo de nuevo.
        </Alert>
      )}

      {showRows && list.total === 0 && <EmptyBlock {...emptyMessage(list.search, list.status)} />}

      {showRows && list.total > 0 && (
        <>
          {/* En teléfono cuatro columnas no entran: cada marca va en su propio renglón. */}
          <Box sx={{ display: { xs: 'block', sm: 'none' } }}>
            {list.rows.map((brand) => (
              <BrandCard
                key={brandKey(brand)}
                brand={brand}
                onEdit={onEdit}
              />
            ))}
          </Box>

          <TableContainer sx={{ display: { xs: 'none', sm: 'block' } }}>
            <Table sx={{ minWidth: 520, ...tableSx }}>
              <TableHead>
                <TableRow>
                  <TableCell scope="col">Marca</TableCell>
                  <TableCell scope="col">Estado</TableCell>
                  <TableCell scope="col">Tiendas activas</TableCell>
                  <TableCell
                    scope="col"
                    aria-label="Acciones"
                  />
                </TableRow>
              </TableHead>
              <TableBody>
                {list.rows.map((brand) => (
                  <BrandRow
                    key={brandKey(brand)}
                    brand={brand}
                    onEdit={onEdit}
                  />
                ))}
              </TableBody>
            </Table>
          </TableContainer>

          <TablePagination
            component="div"
            count={list.total}
            page={list.page}
            onPageChange={(_, next) => list.setPage(next)}
            rowsPerPage={list.rowsPerPage}
            onRowsPerPageChange={(e) => list.setRowsPerPage(parseInt(e.target.value, 10))}
            rowsPerPageOptions={[5, 10, 15, 25, 50]}
            labelRowsPerPage="Por página:"
            labelDisplayedRows={({ from, to, count }) => `${from}–${to} de ${count}`}
            getItemAriaLabel={(type) => (type === 'next' ? 'Página siguiente' : 'Página anterior')}
            sx={{
              borderTop: line,
              // Márgenes más justos en teléfono: a 360px el paginador entra sin deslizar de costado.
              '& .MuiTablePagination-toolbar': { minHeight: 44, pl: { xs: '12px', sm: '20px' } },
              '& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows': {
                fontSize: 12.5,
              },
              '& .MuiTablePagination-input': { mr: { xs: '8px', sm: '32px' } },
              '& .MuiTablePagination-actions': { ml: { xs: '4px', sm: '20px' } },
            }}
          />
        </>
      )}
    </PanelCard>
  );
}
