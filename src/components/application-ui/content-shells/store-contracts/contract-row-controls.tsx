'use client';

import { rowActionSx } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import { StatusPill } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { ContractStatus, StoreContract } from '@/services/store.service';
import { Button, MenuItem, Select, Stack } from '@mui/material';
import { CONTRACT_STATUSES, statusMeta } from './constants';

/** Lo que reciben la tabla y las tarjetas: las mismas filas, dibujadas distinto. */
export type ContractRowsProps = {
  contracts: StoreContract[];
  onChangeStatus: (contract: StoreContract, status: ContractStatus) => void;
  onView: (contract: StoreContract) => void;
  onDelete: (contract: StoreContract) => void;
};

/** El estado del contrato; al tocarlo se despliegan los demás para cambiarlo. */
export function ContractStatusSelect({
  contract,
  onChange,
}: {
  contract: StoreContract;
  onChange: (status: ContractStatus) => void;
}) {
  return (
    <Select
      size="small"
      value={contract.status}
      onChange={(e) => onChange(e.target.value as ContractStatus)}
      renderValue={(value) => {
        const meta = statusMeta(value);
        return (
          <StatusPill
            label={meta.label}
            tone={meta.tone}
          />
        );
      }}
      inputProps={{ 'aria-label': `Estado del contrato de ${contract.storeName}` }}
      sx={{
        height: 34,
        borderRadius: '10px',
        '& .MuiSelect-select': { display: 'flex', alignItems: 'center', py: 0, pl: 0.75 },
      }}
    >
      {CONTRACT_STATUSES.map((status) => (
        <MenuItem
          key={status.value}
          value={status.value}
          sx={{ fontSize: 13.5 }}
        >
          {status.label}
        </MenuItem>
      ))}
    </Select>
  );
}

/** Acciones de una fila, con texto que dice lo que hacen. */
export function ContractActions({
  contract,
  onView,
  onDelete,
}: {
  contract: StoreContract;
  onView: (contract: StoreContract) => void;
  onDelete: (contract: StoreContract) => void;
}) {
  return (
    <Stack
      direction="row"
      gap={0.25}
    >
      <Button
        onClick={() => onView(contract)}
        aria-label={`Ver detalle del contrato de ${contract.storeName}`}
        sx={rowActionSx}
      >
        Ver detalle
      </Button>
      <Button
        color="inherit"
        onClick={() => onDelete(contract)}
        aria-label={`Borrar el contrato de ${contract.storeName}`}
        sx={{ ...rowActionSx, color: 'text.secondary', '&:hover': { color: 'error.main' } }}
      >
        Borrar
      </Button>
    </Stack>
  );
}
