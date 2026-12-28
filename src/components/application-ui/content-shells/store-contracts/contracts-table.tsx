'use client';

import { tableSx } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import { formatMoney } from '@/components/application-ui/content-shells/store-managment/panel/billing/utils/billingFormatters';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { contractTotal, equipmentSummary } from './constants';
import {
  ContractActions,
  ContractStatusSelect,
  type ContractRowsProps,
} from './contract-row-controls';

const secondLineSx = { fontSize: 12, color: 'text.secondary' } as const;

/** La lista en pantallas anchas: una fila por contrato. */
export default function ContractsTable({
  contracts,
  onChangeStatus,
  onView,
  onDelete,
}: ContractRowsProps) {
  return (
    <TableContainer>
      {/* El desglose del costo va en "Ver detalle": en la fila sacaba "Acciones" de la tarjeta. */}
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
            <TableCell scope="col">Tienda</TableCell>
            <TableCell scope="col">Contacto</TableCell>
            <TableCell scope="col">Equipo</TableCell>
            <TableCell
              scope="col"
              className="num"
            >
              Costo total
            </TableCell>
            <TableCell scope="col">Estado</TableCell>
            <TableCell scope="col">Acciones</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {contracts.map((contract) => (
              <TableRow key={contract._id}>
                <TableCell
                  component="th"
                  scope="row"
                >
                  <Typography
                    sx={{ maxWidth: 240, fontSize: 13.5, fontWeight: 700 }}
                    title={contract.storeName}
                    noWrap
                  >
                    {contract.storeName}
                  </Typography>
                  <Typography
                    sx={{ ...secondLineSx, maxWidth: 240 }}
                    title={contract.address}
                    noWrap
                  >
                    {contract.address}
                  </Typography>
                </TableCell>

                <TableCell>
                  <Typography sx={{ fontSize: 13, fontVariantNumeric: 'tabular-nums' }}>
                    {contract.phone}
                  </Typography>
                  <Typography
                    sx={{ ...secondLineSx, maxWidth: 200 }}
                    title={contract.email}
                    noWrap
                  >
                    {contract.email}
                  </Typography>
                </TableCell>

                <TableCell
                  className="soft"
                  sx={{ minWidth: 180 }}
                >
                  {equipmentSummary(contract)}
                </TableCell>

                <TableCell className="num">
                  <Typography sx={{ fontSize: 13.5, fontWeight: 700 }}>
                    {formatMoney(contractTotal(contract))}
                  </Typography>
                </TableCell>

                <TableCell>
                  <ContractStatusSelect
                    contract={contract}
                    onChange={(status) => onChangeStatus(contract, status)}
                  />
                </TableCell>

                <TableCell>
                  <ContractActions
                    contract={contract}
                    onView={onView}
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
