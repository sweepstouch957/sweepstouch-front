'use client';

import { Box, Button, MenuItem, TextField, Typography, type Theme } from '@mui/material';
import { kitButton, panelDivider } from '../../content-shells/store-managment/panel-kit';

const PAGE_SIZES = [5, 10, 15, 25, 50];

export const pageCount = (total: number, limit: number) =>
  Math.max(1, Math.ceil(total / Math.max(1, limit)));

/** Los tamaños de página de siempre, más el actual si llegó otro por la URL. */
export const pageSizes = (limit: number) =>
  PAGE_SIZES.includes(limit) ? PAGE_SIZES : [...PAGE_SIZES, limit].sort((a, b) => a - b);

/** En el teléfono los dos botones se reparten el ancho. */
const stepSx = {
  ...kitButton.outline,
  flex: { xs: '1 1 0', sm: '0 0 auto' },
  minHeight: { xs: 44, sm: 40 },
} as const;

interface Props {
  page: number;
  limit: number;
  total: number;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
}

/** "Página 2 de 5" con Anterior y Siguiente escritos, y cuántas campañas se ven por página. */
export default function CampaignsPager({ page, limit, total, onPageChange, onLimitChange }: Props) {
  const pages = pageCount(total, limit);
  return (
    <Box
      component="nav"
      aria-label="Páginas de campañas"
      sx={{
        px: 2,
        py: 1.25,
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 1,
        borderTop: (t: Theme) => `1px solid ${panelDivider(t)}`,
      }}
    >
      <Typography sx={{ flex: { xs: '1 1 100%', sm: '1 1 120px' }, textAlign: { xs: 'center', sm: 'left' }, fontSize: 12.5, color: 'text.secondary' }}>
        Página {page} de {pages}
      </Typography>
      <TextField
        select
        size="small"
        label="Por página"
        value={limit}
        onChange={(e) => onLimitChange(Number(e.target.value))}
        sx={{ display: { xs: 'none', sm: 'inline-flex' }, width: 104, '& .MuiOutlinedInput-root': { height: 40, borderRadius: '12px', fontSize: 13 } }}
      >
        {pageSizes(limit).map((size) => (
          <MenuItem
            key={size}
            value={size}
            sx={{ fontSize: 13 }}
          >
            {size}
          </MenuItem>
        ))}
      </TextField>
      <Button
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        sx={stepSx}
      >
        Anterior
      </Button>
      <Button
        disabled={page >= pages}
        onClick={() => onPageChange(page + 1)}
        sx={stepSx}
      >
        Siguiente
      </Button>
    </Box>
  );
}
