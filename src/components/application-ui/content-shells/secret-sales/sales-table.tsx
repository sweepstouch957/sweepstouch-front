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
  SaleActions,
  SaleDates,
  SalePeopleButton,
  SaleStatusPill,
  SaleThumb,
  type SaleRowsProps,
} from './sale-row-controls';

/** La lista en pantallas anchas: una fila por venta secreta. */
export function SalesTable({
  sales,
  onEdit,
  onDelete,
  onToggleActive,
  onViewLeads,
  onPreview,
}: SaleRowsProps) {
  return (
    <TableContainer>
      <Table
        sx={{
          minWidth: 820,
          ...tableSx,
          '& th, & td': { ...tableSx['& th, & td'], px: 1.25 },
          '& tr > :first-of-type': { pl: 2.25 },
        }}
      >
        <TableHead>
          <TableRow>
            <TableCell scope="col">Volante</TableCell>
            <TableCell scope="col">Fechas</TableCell>
            <TableCell scope="col">Lo abrieron</TableCell>
            <TableCell scope="col">Estado</TableCell>
            <TableCell scope="col">Acciones</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {sales.map((sale) => (
            <TableRow key={sale._id}>
              <TableCell
                component="th"
                scope="row"
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <SaleThumb
                    sale={sale}
                    onPreview={onPreview}
                  />
                  <Box sx={{ minWidth: 0 }}>
                    <Typography
                      sx={{ maxWidth: 280, fontSize: 13.5, fontWeight: 700 }}
                      title={sale.title}
                      noWrap
                    >
                      {sale.title}
                    </Typography>
                    {sale.description && (
                      <Typography
                        sx={{ maxWidth: 280, fontSize: 12, fontWeight: 400, color: 'text.secondary' }}
                        title={sale.description}
                        noWrap
                      >
                        {sale.description}
                      </Typography>
                    )}
                  </Box>
                </Box>
              </TableCell>

              <TableCell sx={{ minWidth: 170 }}>
                <SaleDates sale={sale} />
              </TableCell>

              <TableCell>
                <SalePeopleButton
                  sale={sale}
                  onViewLeads={onViewLeads}
                />
              </TableCell>

              <TableCell>
                <SaleStatusPill sale={sale} />
              </TableCell>

              <TableCell>
                <SaleActions
                  sale={sale}
                  onEdit={onEdit}
                  onToggleActive={onToggleActive}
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
