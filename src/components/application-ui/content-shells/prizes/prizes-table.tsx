'use client';

import { tableSx } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import { formatDate } from '@/components/application-ui/content-shells/store-managment/panel/billing/utils/billingFormatters';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';
import {
  DeletePrizeButton,
  prizeKey,
  PrizeName,
  PrizeThumb,
  prizeValue,
  type PrizeRowsProps,
} from './prize-row-parts';

/** La lista en pantallas anchas: una fila por premio. */
export default function PrizesTable({ prizes, onPreview, onDelete }: PrizeRowsProps) {
  return (
    <TableContainer>
      <Table sx={{ minWidth: 640, ...tableSx }}>
        <TableHead>
          <TableRow>
            <TableCell>Foto</TableCell>
            <TableCell>Premio</TableCell>
            <TableCell className="num">Valor</TableCell>
            <TableCell>Creado</TableCell>
            <TableCell>Acciones</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {prizes.map((prize) => (
            <TableRow
              key={prizeKey(prize)}
              hover
            >
              <TableCell sx={{ width: 90 }}>
                <PrizeThumb
                  prize={prize}
                  onPreview={onPreview}
                />
              </TableCell>
              <TableCell>
                <PrizeName prize={prize} />
              </TableCell>
              <TableCell className="num">{prizeValue(prize)}</TableCell>
              <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatDate(prize.createdAt)}</TableCell>
              <TableCell sx={{ width: 110 }}>
                <DeletePrizeButton
                  prize={prize}
                  onDelete={onDelete}
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
