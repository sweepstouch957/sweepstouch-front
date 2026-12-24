'use client';

import { Box, Stack } from '@mui/material';
import type { ReactNode } from 'react';
import { AUDIENCE_BANDS } from './audience';

function LegendItem({ swatch, children }: { swatch: ReactNode; children: ReactNode }) {
  return (
    <Stack
      component="li"
      direction="row"
      alignItems="center"
      gap={0.75}
    >
      {swatch}
      {children}
    </Stack>
  );
}

/** Explica lo que el mapa dice con colores, para que nadie tenga que adivinarlo. */
export function StoresMapLegend() {
  return (
    <Stack
      component="ul"
      aria-label="Cómo leer el mapa"
      direction="row"
      flexWrap="wrap"
      alignItems="center"
      columnGap={2}
      rowGap={0.5}
      sx={{ m: 0, p: 0, px: 0.5, listStyle: 'none', fontSize: 12, color: 'text.secondary' }}
    >
      <Box
        component="li"
        sx={{ fontWeight: 600 }}
      >
        Color de cada tienda según sus clientes:
      </Box>
      {AUDIENCE_BANDS.map((band) => (
        <LegendItem
          key={band.label}
          swatch={
            <Box
              sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: `${band.role}.main` }}
            />
          }
        >
          {band.label}
        </LegendItem>
      ))}
      <LegendItem
        swatch={
          <Box
            sx={{
              width: 18,
              height: 18,
              borderRadius: '50%',
              bgcolor: 'primary.main',
              color: 'primary.contrastText',
              display: 'grid',
              placeItems: 'center',
              fontSize: 10,
              fontWeight: 700,
            }}
          >
            3
          </Box>
        }
      >
        Varias tiendas juntas: acerca el mapa para verlas
      </LegendItem>
      <Box component="li">Las tiendas inactivas se ven más claras.</Box>
    </Stack>
  );
}
