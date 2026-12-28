'use client';

import { BrandLogo } from '@/components/admin/stores/BrandLogo';
import { panelDivider, StatusPill } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { rowActionSx } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import type { Brand } from '@/services/brand.service';
import { Box, Button, Stack, TableCell, TableRow, Typography, type Theme } from '@mui/material';
import { isBrandActive } from './use-brand-list';

type RowProps = {
  brand: Brand;
  onEdit: (brand: Brand) => void;
};

function BrandStatus({ brand }: { brand: Brand }) {
  const active = isBrandActive(brand);
  return (
    <StatusPill
      label={active ? 'Activa' : 'Inactiva'}
      tone={active ? 'success' : 'neutral'}
    />
  );
}

function EditButton({ brand, onEdit }: RowProps) {
  return (
    <Button
      onClick={() => onEdit(brand)}
      aria-label={`Editar la marca ${brand.name}`}
      sx={rowActionSx}
    >
      Editar
    </Button>
  );
}

/** Fila de la tabla (pantallas medianas y grandes). */
export function BrandRow({ brand, onEdit }: RowProps) {
  return (
    <TableRow>
      <TableCell
        component="th"
        scope="row"
      >
        <Stack
          direction="row"
          alignItems="center"
          gap={1.25}
        >
          <BrandLogo
            name={brand.name}
            src={brand.image}
          />
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontSize: 13.5, fontWeight: 700 }}>{brand.name}</Typography>
            {brand.slug && (
              <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{brand.slug}</Typography>
            )}
          </Box>
        </Stack>
      </TableCell>
      <TableCell>
        <BrandStatus brand={brand} />
      </TableCell>
      <TableCell sx={{ whiteSpace: 'nowrap' }}>
        <Box
          component="span"
          sx={{ fontWeight: 700 }}
        >
          {brand.storesActive ?? 0}
        </Box>{' '}
        <Box
          component="span"
          className="soft"
        >
          de {brand.storesTotal ?? 0}
        </Box>
      </TableCell>
      <TableCell align="right">
        <EditButton
          brand={brand}
          onEdit={onEdit}
        />
      </TableCell>
    </TableRow>
  );
}

/** La misma marca en teléfono: todo a la vista, sin deslizar la tabla hacia el costado. */
export function BrandCard({ brand, onEdit }: RowProps) {
  return (
    <Stack
      direction="row"
      alignItems="center"
      gap={1.25}
      sx={{
        px: 2,
        py: 1.25,
        borderBottom: (theme: Theme) => `1px solid ${panelDivider(theme)}`,
        '&:last-of-type': { borderBottom: 0 },
      }}
    >
      <BrandLogo
        name={brand.name}
        src={brand.image}
      />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography sx={{ fontSize: 13.5, fontWeight: 700, wordBreak: 'break-word' }}>
          {brand.name}
        </Typography>
        <Stack
          direction="row"
          alignItems="center"
          flexWrap="wrap"
          gap={0.75}
          sx={{ mt: 0.5 }}
        >
          <BrandStatus brand={brand} />
          <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
            {brand.storesActive ?? 0} de {brand.storesTotal ?? 0} tiendas activas
          </Typography>
        </Stack>
      </Box>
      <EditButton
        brand={brand}
        onEdit={onEdit}
      />
    </Stack>
  );
}
