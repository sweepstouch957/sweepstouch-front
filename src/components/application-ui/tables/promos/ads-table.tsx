'use client';

import { tableSx } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import {
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import {
  AdActions,
  AdStatusPill,
  AdStore,
  AdThumb,
  adTitle,
  type AdRowsProps,
} from './ad-row-parts';
import { placeLabel, promoDateRange } from './constants';
import { adOrigin } from './store-ad-row';

/** La lista en pantallas anchas: una fila por anuncio. */
export function AdsTable({ promos, onEdit, onDelete, onPreview }: AdRowsProps) {
  return (
    <TableContainer>
      <Table
        sx={{
          minWidth: 860,
          ...tableSx,
          '& th, & td': { ...tableSx['& th, & td'], px: 1.25 },
          '& tr > :first-of-type': { pl: 2.25 },
        }}
      >
        <TableHead>
          <TableRow>
            <TableCell scope="col">Anuncio</TableCell>
            <TableCell scope="col">Tienda</TableCell>
            <TableCell scope="col">Fechas</TableCell>
            <TableCell scope="col">Dónde se muestra</TableCell>
            <TableCell scope="col">Estado</TableCell>
            <TableCell scope="col">Acciones</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {promos.map((promo) => (
            <TableRow key={promo._id}>
              <TableCell
                component="th"
                scope="row"
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <AdThumb
                    promo={promo}
                    onPreview={onPreview}
                  />
                  <Box sx={{ minWidth: 0 }}>
                    <Typography
                      sx={{ maxWidth: 260, fontSize: 13.5, fontWeight: 700 }}
                      title={adTitle(promo)}
                      noWrap
                    >
                      {adTitle(promo)}
                    </Typography>
                    <Typography
                      sx={{ maxWidth: 260, fontSize: 12, fontWeight: 400, color: 'text.secondary' }}
                      title={adOrigin(promo)}
                      noWrap
                    >
                      {adOrigin(promo)}
                    </Typography>
                  </Box>
                </Box>
              </TableCell>

              <TableCell sx={{ maxWidth: 220 }}>
                <AdStore promo={promo} />
              </TableCell>

              <TableCell
                className="soft"
                sx={{ minWidth: 170 }}
              >
                {promoDateRange(promo.startDate, promo.endDate)}
              </TableCell>

              <TableCell className="soft">{placeLabel(promo.type)}</TableCell>

              <TableCell>
                <AdStatusPill promo={promo} />
              </TableCell>

              <TableCell>
                <AdActions
                  promo={promo}
                  onEdit={onEdit}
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
