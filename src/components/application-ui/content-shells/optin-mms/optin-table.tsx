'use client';

import {
  rowActionSx,
  tableSx,
} from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import {
  money,
  num,
} from '@/components/application-ui/content-shells/store-managment/panel/sweepstakes/constants';
import type { SortField, StoreRow } from '@/hooks/optin/useOptinMmsReport';
import {
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TableSortLabel,
  Typography,
} from '@mui/material';
import {
  NUMBER_COLUMNS,
  planLabel,
  rateText,
  type OptinRowsProps,
  type Sort,
} from './constants';

type Props = OptinRowsProps & {
  sort: Sort;
  onSort: (field: SortField) => void;
};

const NUMBER_CELL: Record<Exclude<SortField, 'name'>, (row: StoreRow) => string> = {
  total: (row) => num(row.total),
  sent: (row) => num(row.sent),
  skipped: (row) => num(row.skipped),
  rate: rateText,
  cost: (row) => money(row.cost),
};

function SortHeader({
  field,
  label,
  sort,
  onSort,
  numeric = false,
}: Pick<Props, 'sort' | 'onSort'> & { field: SortField; label: string; numeric?: boolean }) {
  const active = sort.field === field;
  return (
    <TableCell
      scope="col"
      className={numeric ? 'num' : undefined}
      sortDirection={active ? sort.dir : false}
    >
      <TableSortLabel
        active={active}
        direction={active ? sort.dir : 'desc'}
        onClick={() => onSort(field)}
      >
        {label}
      </TableSortLabel>
    </TableCell>
  );
}

/** La lista en pantallas anchas: una fila por tienda; el encabezado ordena la columna. */
export default function OptinTable({ rows, sort, onSort, onOpenStore }: Props) {
  return (
    <TableContainer>
      <Table sx={{ minWidth: 760, ...tableSx, '& .MuiTableCell-root': { px: 1.5 } }}>
        <TableHead>
          <TableRow>
            <SortHeader
              field="name"
              label="Tienda"
              sort={sort}
              onSort={onSort}
            />
            {NUMBER_COLUMNS.map((column) => (
              <SortHeader
                key={column.field}
                field={column.field}
                label={column.label}
                sort={sort}
                onSort={onSort}
                numeric
              />
            ))}
            <TableCell scope="col">Acciones</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row) => (
            <TableRow
              key={row.id}
              hover
              onClick={() => onOpenStore(row.id)}
              sx={{ cursor: 'pointer' }}
            >
              <TableCell
                component="th"
                scope="row"
              >
                <Typography
                  sx={{ maxWidth: 240, fontSize: 13.5, fontWeight: 700 }}
                  title={row.name}
                  noWrap
                >
                  {row.name}
                </Typography>
                {row.type && (
                  <Typography sx={{ fontSize: 12, fontWeight: 400, color: 'text.secondary' }}>
                    {planLabel(row.type)}
                  </Typography>
                )}
              </TableCell>

              {NUMBER_COLUMNS.map((column) => (
                <TableCell
                  key={column.field}
                  className="num"
                  sx={column.field === 'cost' ? { fontWeight: 700 } : undefined}
                >
                  {NUMBER_CELL[column.field](row)}
                </TableCell>
              ))}

              <TableCell>
                <Button
                  aria-label={`Ver la tienda ${row.name}`}
                  onClick={(e) => {
                    // La fila entera también abre la tienda: sin esto se abriría dos veces.
                    e.stopPropagation();
                    onOpenStore(row.id);
                  }}
                  sx={rowActionSx}
                >
                  Ver tienda
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
