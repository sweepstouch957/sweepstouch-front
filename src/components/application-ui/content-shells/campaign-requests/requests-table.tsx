'use client';

import { tableSx } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import { formatDate } from '@/components/application-ui/content-shells/store-managment/panel/billing/utils/billingFormatters';
import { StatusPill } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { campaignDates, daysLabel, requestTitle, statusMeta, storeLabel } from './constants';
import {
  DesignPreview,
  OpenRequestLink,
  ProductsPreview,
  softLineSx,
  twoLinesSx,
  type RequestRowsProps,
} from './request-row-parts';

/** La lista en pantallas anchas: una fila por solicitud. Tocar la fila la abre. */
export default function RequestsTable({ requests, onOpen }: RequestRowsProps) {
  return (
    <TableContainer>
      <Table
        sx={{
          minWidth: 960,
          ...tableSx,
          '& th, & td': { ...tableSx['& th, & td'], px: 1.25, verticalAlign: 'top' },
          '& tr > :first-of-type': { pl: 2.25 },
          '& tbody tr': { cursor: 'pointer' },
        }}
      >
        <TableHead>
          <TableRow>
            <TableCell scope="col">Tienda</TableCell>
            <TableCell scope="col">Campaña</TableCell>
            <TableCell scope="col">Fechas</TableCell>
            <TableCell scope="col">Productos</TableCell>
            <TableCell scope="col">Diseño</TableCell>
            <TableCell scope="col">Estado</TableCell>
            <TableCell scope="col">Acciones</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {requests.map((request) => {
            const status = statusMeta(request.status);
            return (
              <TableRow
                key={request._id}
                hover
                onClick={() => onOpen(request)}
              >
                <TableCell
                  component="th"
                  scope="row"
                  sx={{ maxWidth: 200 }}
                >
                  <Typography sx={{ fontSize: 13.5, fontWeight: 700, overflowWrap: 'anywhere' }}>
                    {storeLabel(request)}
                  </Typography>
                  {request.storePhone && <Typography sx={softLineSx}>{request.storePhone}</Typography>}
                  <Typography sx={softLineSx}>Pedida el {formatDate(request.createdAt)}</Typography>
                </TableCell>

                <TableCell sx={{ maxWidth: 260 }}>
                  <Typography sx={{ fontSize: 13.5, fontWeight: 700, overflowWrap: 'anywhere' }}>
                    {requestTitle(request)}
                  </Typography>
                  {request.promotionText && (
                    <Typography sx={{ ...softLineSx, ...twoLinesSx }}>{request.promotionText}</Typography>
                  )}
                  {request.specialNotes && (
                    <Typography sx={{ ...softLineSx, ...twoLinesSx, color: 'text.primary' }}>
                      Nota: {request.specialNotes}
                    </Typography>
                  )}
                </TableCell>

                <TableCell sx={{ minWidth: 150 }}>
                  <Typography sx={{ fontSize: 13 }}>
                    {campaignDates(request) || 'Sin fechas todavía'}
                  </Typography>
                  <Typography sx={softLineSx}>{daysLabel(request.durationDays)}</Typography>
                </TableCell>

                <TableCell sx={{ maxWidth: 220 }}>
                  <ProductsPreview products={request.products} />
                </TableCell>

                <TableCell sx={{ maxWidth: 240 }}>
                  <DesignPreview request={request} />
                </TableCell>

                <TableCell>
                  <StatusPill
                    label={status.label}
                    tone={status.tone}
                  />
                </TableCell>

                <TableCell>
                  <OpenRequestLink request={request} />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
