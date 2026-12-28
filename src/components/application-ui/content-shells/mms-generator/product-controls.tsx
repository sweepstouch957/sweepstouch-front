'use client';

import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import ImageSearchRoundedIcon from '@mui/icons-material/ImageSearchRounded';
import StarBorderRoundedIcon from '@mui/icons-material/StarBorderRounded';
import StarRoundedIcon from '@mui/icons-material/StarRounded';
import { Avatar, Box, IconButton, MenuItem, TextField, Tooltip } from '@mui/material';
import { PRODUCT_CATEGORIES } from './mms-model';
import type { ExtractedProduct } from './types';

/** Lo que reciben la tabla (escritorio) y las tarjetas (teléfono): mismos datos, mismos avisos. */
export interface ProductRowsProps {
  products: ExtractedProduct[];
  onPatch: (index: number, patch: Partial<ExtractedProduct>) => void;
  onToggleHero: (index: number) => void;
  onRemove: (index: number) => void;
  onSearchPhoto: (index: number) => void;
  onZoomPhoto: (product: ExtractedProduct) => void;
}

export const productKey = (product: ExtractedProduct, index: number) => product._id || index;

/** Cómo se nombra el producto en las etiquetas para lectores de pantalla. */
export const productLabel = (product: ExtractedProduct, index: number) =>
  product.name || `producto ${index + 1}`;

export function HeroToggle({ isHero, label, onClick }: { isHero: boolean; label: string; onClick: () => void }) {
  const title = isHero ? 'Quitar como producto principal' : 'Poner como producto principal';
  return (
    <Tooltip title={title}>
      <IconButton
        size="small"
        aria-label={`${title}: ${label}`}
        aria-pressed={isHero}
        onClick={onClick}
        color={isHero ? 'primary' : 'default'}
      >
        {isHero ? <StarRoundedIcon /> : <StarBorderRoundedIcon />}
      </IconButton>
    </Tooltip>
  );
}

/** La foto del producto: con foto se toca para verla grande; sin foto, para buscarle una. */
export function ProductPhoto({
  product,
  label,
  onZoom,
  onSearch,
}: {
  product: ExtractedProduct;
  label: string;
  onZoom: () => void;
  onSearch: () => void;
}) {
  const hasPhoto = Boolean(product.imageUrl);
  const title = hasPhoto ? 'Ver la foto en grande' : 'Sin foto. Toca para buscarle una';
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.25 }}>
      <Tooltip title={title}>
        <Avatar
          component="button"
          type="button"
          aria-label={`${title}: ${label}`}
          src={product.imageUrl || undefined}
          variant="rounded"
          onClick={hasPhoto ? onZoom : onSearch}
          sx={{
            width: 44,
            height: 44,
            p: 0,
            cursor: 'pointer',
            color: 'text.disabled',
            bgcolor: 'background.default',
            border: hasPhoto ? '1px solid' : '1.5px dashed',
            borderColor: 'divider',
            '&:hover, &:focus-visible': { borderColor: 'primary.main', color: 'primary.main' },
          }}
        >
          <ImageSearchRoundedIcon fontSize="small" />
        </Avatar>
      </Tooltip>
      {hasPhoto && (
        <Tooltip title="Cambiar la foto">
          <IconButton
            size="small"
            aria-label={`Cambiar la foto: ${label}`}
            onClick={onSearch}
          >
            <ImageSearchRoundedIcon sx={{ fontSize: 18 }} />
          </IconButton>
        </Tooltip>
      )}
    </Box>
  );
}

export function CategorySelect({
  value,
  label,
  showLabel = false,
  onChange,
}: {
  value?: string;
  /** Nombre del producto, para el lector de pantalla. */
  label: string;
  /** En las tarjetas del teléfono el campo lleva su etiqueta a la vista. */
  showLabel?: boolean;
  onChange: (category: string) => void;
}) {
  return (
    <TextField
      select
      label={showLabel ? 'Categoría' : undefined}
      value={value || 'other'}
      onChange={(e) => onChange(e.target.value)}
      size="small"
      variant={showLabel ? 'outlined' : 'standard'}
      fullWidth
      inputProps={{ 'aria-label': `Categoría: ${label}` }}
      sx={{ '& .MuiSelect-select': { fontSize: 13 } }}
    >
      {PRODUCT_CATEGORIES.map((category) => (
        <MenuItem
          key={category.value}
          value={category.value}
          sx={{ fontSize: 13 }}
        >
          {category.label}
        </MenuItem>
      ))}
    </TextField>
  );
}

export function RemoveProductButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Tooltip title="Quitar producto">
      <IconButton
        size="small"
        aria-label={`Quitar producto: ${label}`}
        onClick={onClick}
      >
        <DeleteOutlineRoundedIcon fontSize="small" />
      </IconButton>
    </Tooltip>
  );
}
