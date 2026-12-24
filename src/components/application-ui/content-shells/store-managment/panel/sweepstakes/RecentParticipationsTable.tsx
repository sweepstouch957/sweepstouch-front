'use client';

import { formatPhone } from '@/components/lists-analytics/people';
import {
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';
import { EmptyBlock, PanelCard, SectionHeader, StatusPill } from '../../panel-kit';
import { methodLabel, num, whenLabel, type RecentParticipation } from './constants';
import { panelTableSx } from './panel-table';

interface Props {
  rows: RecentParticipation[];
  /** Registros del período; la tabla sólo trae los últimos. */
  total: number;
  loading: boolean;
}

const COLUMNS = [
  { label: 'Teléfono', width: '30%' },
  { label: 'Por dónde', width: '22%' },
  { label: 'Cliente', width: '22%' },
  { label: 'Cuándo', width: '26%' },
];

const countHint = (shown: number, total: number) =>
  total > shown
    ? `Los ${shown} más recientes de ${num(total)}`
    : `${num(total)} en el período`;

/** Bloque "Últimos registros" del diseño. */
export default function RecentParticipationsTable({ rows, total, loading }: Props) {
  const empty = !loading && rows.length === 0;

  return (
    <PanelCard>
      <SectionHeader
        title="Últimos registros"
        hint={loading || empty ? undefined : countHint(rows.length, total)}
      />
      {empty ? (
        <EmptyBlock
          title="Nadie se registró en este período"
          hint="Cuando alguien se registre aparece aquí, con la hora y por dónde entró."
        />
      ) : (
        <TableContainer>
          <Table sx={{ minWidth: 560, ...panelTableSx }}>
            <TableHead>
              <TableRow>
                {COLUMNS.map((column) => (
                  <TableCell
                    key={column.label}
                    sx={{ width: column.width }}
                  >
                    {column.label}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {loading
                ? Array.from({ length: 5 }, (_, i) => (
                    <TableRow key={i}>
                      {COLUMNS.map((column) => (
                        <TableCell key={column.label}>
                          <Skeleton />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                : rows.map((row, i) => (
                    <TableRow key={row.id || i}>
                      <TableCell
                        component="th"
                        scope="row"
                        sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}
                        title={
                          row.participantNumber != null
                            ? `Participante n.º ${row.participantNumber}`
                            : undefined
                        }
                      >
                        {formatPhone(row.customer?.phone) || 'Sin teléfono'}
                      </TableCell>
                      <TableCell>{methodLabel(row.method)}</TableCell>
                      <TableCell>
                        <StatusPill
                          label={row.isNewUser ? 'Nuevo' : 'Ya registrado'}
                          tone={row.isNewUser ? 'success' : 'neutral'}
                          dot={false}
                        />
                      </TableCell>
                      <TableCell sx={{ color: 'text.secondary' }}>
                        {whenLabel(row.registeredAt)}
                      </TableCell>
                    </TableRow>
                  ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </PanelCard>
  );
}
