'use client';

import {
  EmptyBlock,
  panelDivider,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { useShowMore } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import {
  money,
  num,
} from '@/components/application-ui/content-shells/store-managment/panel/sweepstakes/constants';
import type { OptinFooter, SortField } from '@/hooks/optin/useOptinMmsReport';
import { Alert, Box, Skeleton, Stack, Typography, useMediaQuery, type Theme } from '@mui/material';
import { registrations, storeCount, type OptinRowsProps, type Sort } from './constants';
import OptinCards from './optin-cards';
import OptinTable from './optin-table';

type Props = OptinRowsProps & {
  /** Primera carga: todavía no hay filas que mostrar. */
  loading: boolean;
  /** No llegaron los números del período. */
  failed: boolean;
  /** Qué decir cuando no hay filas (depende de si se buscó o se filtró). */
  empty: { title: string; hint: string };
  /** Suma de las tiendas de la lista; sin ella no se pinta el renglón de totales. */
  totals?: OptinFooter;
  sort: Sort;
  onSort: (field: SortField) => void;
};

/** Cuántas tiendas se ven de entrada; el resto llega con «Ver más tiendas». */
const FIRST_ROWS = 25;

const footerSx = {
  px: 2.25,
  py: 1.25,
  borderTop: (t: Theme) => `1px solid ${panelDivider(t)}`,
} as const;

/** La lista de tiendas con sus estados: cargando, error, vacía, filas, «ver más» y totales. */
export default function OptinList({
  rows,
  loading,
  failed,
  empty,
  totals,
  sort,
  onSort,
  onOpenStore,
}: Props) {
  const isWide = useMediaQuery((t: Theme) => t.breakpoints.up('md'));
  const { visible, hidden, showMore } = useShowMore(rows, FIRST_ROWS);

  if (loading) {
    return (
      <Stack
        gap={1}
        sx={{ p: 2 }}
        aria-busy
        aria-label="Cargando tiendas"
      >
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton
            key={i}
            variant="rounded"
            height={52}
          />
        ))}
      </Stack>
    );
  }

  if (failed) {
    return (
      <Alert
        severity="error"
        sx={{ m: 2, fontSize: 13 }}
      >
        No se pudieron cargar los números de estas fechas. Elige otro mes o vuelve a cargar la
        página.
      </Alert>
    );
  }

  if (rows.length === 0) {
    return (
      <EmptyBlock
        title={empty.title}
        hint={empty.hint}
      />
    );
  }

  return (
    <>
      {isWide ? (
        <OptinTable
          rows={visible}
          sort={sort}
          onSort={onSort}
          onOpenStore={onOpenStore}
        />
      ) : (
        <OptinCards
          rows={visible}
          onOpenStore={onOpenStore}
        />
      )}

      {hidden > 0 && (
        <Box
          component="button"
          type="button"
          onClick={showMore}
          sx={{
            ...footerSx,
            width: '100%',
            border: 0,
            bgcolor: 'transparent',
            color: 'primary.main',
            fontFamily: 'inherit',
            fontSize: 13,
            fontWeight: 700,
            cursor: 'pointer',
            '&:hover': { bgcolor: 'action.hover' },
            '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: -2 },
          }}
        >
          Ver más tiendas (faltan {num(hidden)})
        </Box>
      )}

      {totals && (
        <Typography sx={{ ...footerSx, fontSize: 12.5, color: 'text.secondary', lineHeight: 1.5 }}>
          <Box
            component="span"
            sx={{ fontWeight: 700, color: 'text.primary' }}
          >
            En total ({storeCount(rows.length)}):
          </Box>{' '}
          {registrations(totals.total)} · {num(totals.sent)} con mensaje · {num(totals.skipped)} sin
          mensaje · {money(totals.cost)}
        </Typography>
      )}
    </>
  );
}
