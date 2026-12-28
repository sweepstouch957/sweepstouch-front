'use client';

import {
  kitButton,
  panelDivider,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { Box, Button, MenuItem, TextField, Typography, type Theme } from '@mui/material';
import { adCountLabel } from './constants';

const PAGE_SIZES = [5, 10, 15, 20];

interface Props {
  page: number;
  limit: number;
  /** Anuncios de la búsqueda o filtro actual, sumando todas las páginas. */
  total: number;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
}

/** "Página 2 de 5" con Anterior y Siguiente escritos, y cuántos anuncios ver por página. */
export function AdsPager({ page, limit, total, onPageChange, onLimitChange }: Props) {
  // Con tan pocos anuncios no hay nada que paginar: los controles sólo estorban.
  if (total <= PAGE_SIZES[0]) return null;
  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <Box
      component="nav"
      aria-label="Páginas de anuncios"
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
      <Typography sx={{ flex: '1 1 160px', fontSize: 12.5, color: 'text.secondary' }}>
        Página {page} de {totalPages} · {adCountLabel(total)}
      </Typography>
      <TextField
        size="small"
        select
        value={limit}
        onChange={(e) => onLimitChange(Number(e.target.value))}
        SelectProps={{ inputProps: { 'aria-label': 'Anuncios por página' } }}
        sx={{ '& .MuiOutlinedInput-root': { height: 40, borderRadius: '12px', fontSize: 13 } }}
      >
        {PAGE_SIZES.map((size) => (
          <MenuItem
            key={size}
            value={size}
            sx={{ fontSize: 13 }}
          >
            {size} por página
          </MenuItem>
        ))}
      </TextField>
      <Button
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        sx={kitButton.outline}
      >
        Anterior
      </Button>
      <Button
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        sx={kitButton.outline}
      >
        Siguiente
      </Button>
    </Box>
  );
}
