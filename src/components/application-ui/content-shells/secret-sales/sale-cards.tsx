'use client';

import { panelDivider } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { Box, Typography, type Theme } from '@mui/material';
import {
  SaleActions,
  SaleDates,
  SalePeopleButton,
  SaleStatusPill,
  SaleThumb,
  type SaleRowsProps,
} from './sale-row-controls';

/** La lista en el teléfono: una tarjeta por venta secreta, sin tabla que arrastrar de lado. */
export function SaleCards({
  sales,
  onEdit,
  onDelete,
  onToggleActive,
  onViewLeads,
  onPreview,
}: SaleRowsProps) {
  return (
    <Box
      component="ul"
      sx={{ listStyle: 'none', m: 0, p: 0 }}
    >
      {sales.map((sale) => (
        <Box
          component="li"
          key={sale._id}
          sx={{
            px: 2,
            py: 1.75,
            display: 'flex',
            flexDirection: 'column',
            gap: 1,
            borderBottom: (t: Theme) => `1px solid ${panelDivider(t)}`,
            '&:last-of-type': { borderBottom: 0 },
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <SaleThumb
              sale={sale}
              onPreview={onPreview}
            />
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography
                component="h3"
                sx={{ m: 0, fontSize: 14, fontWeight: 700, overflowWrap: 'anywhere' }}
              >
                {sale.title}
              </Typography>
              <SaleDates sale={sale} />
            </Box>
          </Box>

          {sale.description && (
            <Typography sx={{ fontSize: 12.5, color: 'text.secondary', overflowWrap: 'anywhere' }}>
              {sale.description}
            </Typography>
          )}

          <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
            <SaleStatusPill sale={sale} />
            <SalePeopleButton
              sale={sale}
              onViewLeads={onViewLeads}
            />
          </Box>

          <SaleActions
            sale={sale}
            onEdit={onEdit}
            onToggleActive={onToggleActive}
            onDelete={onDelete}
          />
        </Box>
      ))}
    </Box>
  );
}
