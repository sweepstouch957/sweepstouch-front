'use client';

import { formatMoney } from '@/components/application-ui/content-shells/store-managment/panel/billing/utils/billingFormatters';
import { panelDivider } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { Box, Typography, type Theme } from '@mui/material';
import { contractTotal, equipmentSummary } from './constants';
import {
  ContractActions,
  ContractStatusSelect,
  type ContractRowsProps,
} from './contract-row-controls';

const lineSx = { fontSize: 12.5, color: 'text.secondary', overflowWrap: 'anywhere' } as const;

/** La lista en el teléfono: una tarjeta por contrato, sin tabla que arrastrar de lado. */
export default function ContractCards({
  contracts,
  onChangeStatus,
  onView,
  onDelete,
}: ContractRowsProps) {
  return (
    <Box
      component="ul"
      sx={{ listStyle: 'none', m: 0, p: 0 }}
    >
      {contracts.map((contract) => (
        <Box
          component="li"
          key={contract._id}
          sx={{
            px: 2,
            py: 1.75,
            display: 'flex',
            flexDirection: 'column',
            gap: 0.5,
            borderBottom: (t: Theme) => `1px solid ${panelDivider(t)}`,
            '&:last-of-type': { borderBottom: 0 },
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1.5 }}>
            <Typography
              component="h3"
              sx={{ m: 0, flex: 1, minWidth: 0, fontSize: 14, fontWeight: 700, overflowWrap: 'anywhere' }}
            >
              {contract.storeName}
            </Typography>
            <Typography
              sx={{ fontSize: 14, fontWeight: 700, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}
            >
              {formatMoney(contractTotal(contract))}
            </Typography>
          </Box>

          <Typography sx={lineSx}>{contract.address}</Typography>
          <Typography sx={lineSx}>
            {[contract.phone, contract.email].filter(Boolean).join(' · ')}
          </Typography>
          <Typography sx={lineSx}>{equipmentSummary(contract)}</Typography>

          <Box
            sx={{
              mt: 0.75,
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1,
            }}
          >
            <ContractStatusSelect
              contract={contract}
              onChange={(status) => onChangeStatus(contract, status)}
            />
            <ContractActions
              contract={contract}
              onView={onView}
              onDelete={onDelete}
            />
          </Box>
        </Box>
      ))}
    </Box>
  );
}
