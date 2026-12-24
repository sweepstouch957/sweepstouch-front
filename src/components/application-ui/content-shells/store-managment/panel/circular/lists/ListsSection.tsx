'use client';

/**
 * «Listas de los clientes»: buscar, validar (toda o por producto), dar más tiempo y reabrir.
 * Lo que da puntos o no se puede deshacer se confirma antes, con el cliente y los números a
 * la vista. Desde la cabecera se abren, debajo, las compras y la prueba de mensaje.
 */
import {
  kitButton,
  PanelCard,
  panelDivider,
  StatusPill,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { useConfirm } from '@/components/base/confirm';
import DataState from '@/components/base/data-state';
import { useDebouncedValue } from '@/hooks/useDebounceValue';
import type { AdminShoppingList } from '@/services/shopping-lists.service';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import {
  Box,
  Button,
  IconButton,
  InputAdornment,
  TablePagination,
  TextField,
  Typography,
} from '@mui/material';
import { useCallback, useState } from 'react';
import { fmtDate } from '../shared';
import type { ListsFilter } from './constants';
import ListDetailDialog from './ListDetailDialog';
import ListsFilters from './ListsFilters';
import ListsTable from './ListsTable';
import { useShoppingListActions, useShoppingLists } from './use-shopping-lists';

type Props = {
  storeSlug: string;
  /** «Ver compras» está abierto debajo. */
  purchasesOpen?: boolean;
  onTogglePurchases?: () => void;
  /** «Enviarme una prueba» está abierto debajo. */
  testOpen?: boolean;
  onToggleTest?: () => void;
};

const openSx = { ...kitButton.outline, borderColor: 'primary.main', color: 'primary.main' };

export default function ListsSection({
  storeSlug,
  purchasesOpen = false,
  onTogglePurchases,
  testOpen = false,
  onToggleTest,
}: Props) {
  const confirm = useConfirm();
  const [status, setStatus] = useState<ListsFilter>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [limit, setLimit] = useState(25);
  const [detailQr, setDetailQr] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<AdminShoppingList | null>(null);

  const q = useDebouncedValue(search.trim(), 350);
  const { summary, lists } = useShoppingLists(storeSlug, status, { q, page, limit });
  const { validate, extend, setExpiry, reopen } = useShoppingListActions();
  const s = summary.data;
  const items = lists.data?.items ?? [];
  const total = lists.data?.total ?? 0;
  // El detalle sigue a la lista fresca (tras validar o darle más tiempo); si salió de la
  // página por un filtro, se queda con la última copia.
  const detail = detailQr ? items.find((l) => l.qrCode === detailQr) || snapshot : null;

  const who = (l: AdminShoppingList) => l.customerName || l.customerPhone || l.qrCode;

  const askValidate = useCallback(
    (l: AdminShoppingList, picked?: string[]) =>
      confirm({
        title: picked ? '¿Validar sólo estos productos?' : '¿Validar toda la lista?',
        description:
          'El cliente gana sus puntos y se le avisa por mensaje. Es lo mismo que hace la cajera en la tablet.',
        details: [
          ['Cliente', who(l)],
          ['Lista', l.qrCode],
          [
            'Productos que se validan',
            `${picked ? picked.length : l.totalItems} de ${l.totalItems}`,
          ],
        ],
        severity: 'primary',
        confirmLabel: 'Validar y dar puntos',
        action: () => validate.mutateAsync({ qrCode: l.qrCode, items: picked }),
      }),
    [confirm, validate]
  );

  const askReopen = useCallback(
    (l: AdminShoppingList) =>
      confirm({
        title: '¿Reabrir esta lista?',
        description:
          'Vuelve a quedar por validar. Los puntos que ya ganó el cliente NO se descuentan solos: si hay que quitarlos, se ajusta en su saldo.',
        details: [
          ['Cliente', who(l)],
          ['Validada el', fmtDate(l.validatedAt)],
          ['Puntos que ya ganó', `${l.pointsAwarded || 0} pts`],
        ],
        confirmLabel: 'Reabrir',
        action: () => reopen.mutateAsync(l.qrCode),
      }),
    [confirm, reopen]
  );

  const open = useCallback((l: AdminShoppingList) => {
    setSnapshot(l);
    setDetailQr(l.qrCode);
  }, []);
  const extendMutate = extend.mutate;
  const onExtend = useCallback((l: AdminShoppingList) => extendMutate(l.qrCode), [extendMutate]);

  const changeStatus = (v: ListsFilter) => {
    setStatus(v);
    setPage(0);
  };

  return (
    <PanelCard>
      {/* Cabecera del diseño: qué es, en una línea, y las dos puertas a lo demás. */}
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 1.25,
          px: 2.25,
          py: 1.75,
          borderBottom: (t) => `1px solid ${panelDivider(t)}`,
        }}
      >
        <Box sx={{ flex: '1 1 240px', minWidth: 0 }}>
          <Typography
            component="h2"
            sx={{ m: 0, fontSize: 14.5, fontWeight: 700 }}
          >
            Listas de los clientes
          </Typography>
          <Typography sx={{ mt: 0.25, fontSize: 12.5, color: 'text.secondary' }}>
            Al validar una lista el cliente gana sus puntos.
          </Typography>
        </Box>
        {onTogglePurchases && (
          <Button
            aria-expanded={purchasesOpen}
            onClick={onTogglePurchases}
            sx={purchasesOpen ? openSx : kitButton.outline}
          >
            Ver compras
          </Button>
        )}
        {onToggleTest && (
          <Button
            aria-expanded={testOpen}
            onClick={onToggleTest}
            sx={testOpen ? openSx : kitButton.outline}
          >
            Enviarme una prueba
          </Button>
        )}
      </Box>

      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 1.25,
          px: 2.25,
          py: 1.5,
          borderBottom: (t) => `1px solid ${panelDivider(t)}`,
        }}
      >
        <ListsFilters
          value={status}
          summary={s}
          onChange={changeStatus}
        />
        <TextField
          size="small"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(0);
          }}
          onKeyDown={(e) => e.key === 'Escape' && setSearch('')}
          placeholder="Buscar por cliente, teléfono o código…"
          inputProps={{ 'aria-label': 'Buscar listas' }}
          sx={{
            flex: '1 1 220px',
            minWidth: 0,
            maxWidth: 380,
            '& .MuiOutlinedInput-root': { borderRadius: '12px' },
            '& input': { fontSize: 13.5 },
          }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchRoundedIcon fontSize="small" />
              </InputAdornment>
            ),
            endAdornment: search ? (
              <InputAdornment position="end">
                <IconButton
                  size="small"
                  aria-label="Borrar búsqueda"
                  onClick={() => {
                    setSearch('');
                    setPage(0);
                  }}
                >
                  <CloseRoundedIcon fontSize="small" />
                </IconButton>
              </InputAdornment>
            ) : undefined,
          }}
        />
        {s && (
          <Box sx={{ ml: 'auto' }}>
            <StatusPill
              label={`${s.pointsAwarded.toLocaleString('es')} puntos dados`}
              tone="success"
            />
          </Box>
        )}
      </Box>

      <DataState
        loading={lists.isLoading}
        error={lists.isError}
        onRetry={() => lists.refetch()}
        empty={!items.length}
        emptyTitle={q ? `Ninguna lista con «${q}»` : 'Sin listas'}
        emptyHint={
          q
            ? 'Prueba con el teléfono completo o el código de la lista.'
            : 'Cuando un cliente arme su lista en esta tienda, aparece aquí para validarla.'
        }
      >
        <ListsTable
          items={items}
          busy={lists.isFetching}
          extending={extend.isPending ? (extend.variables as string) : null}
          onOpen={open}
          onValidate={askValidate}
          onExtend={onExtend}
          onReopen={askReopen}
        />
        {/* Antes se pedían 50 y las demás no existían para la pantalla. */}
        <TablePagination
          component="div"
          count={total}
          page={page}
          onPageChange={(_, p) => setPage(p)}
          rowsPerPage={limit}
          onRowsPerPageChange={(e) => {
            setLimit(Number(e.target.value));
            setPage(0);
          }}
          rowsPerPageOptions={[25, 50, 100]}
          labelRowsPerPage="Por página"
          labelDisplayedRows={({ from, to, count }) => `${from}–${to} de ${count}`}
          sx={{
            borderTop: (t) => `1px solid ${panelDivider(t)}`,
            '& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows': {
              fontSize: 12.5,
            },
          }}
        />
      </DataState>

      <ListDetailDialog
        list={detail}
        onClose={() => setDetailQr(null)}
        onValidate={askValidate}
        onReopen={askReopen}
        onExtend={onExtend}
        onSetExpiry={(l, expiresAt) => setExpiry.mutate({ qrCode: l.qrCode, expiresAt })}
        savingExpiry={setExpiry.isPending}
      />
    </PanelCard>
  );
}
