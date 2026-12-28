'use client';

import {
  EmptyBlock,
  kitButton,
  PageHeader,
  PANEL,
  PanelCard,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import { Box, Button, Skeleton, Stack } from '@mui/material';
import dynamic from 'next/dynamic';
import { useCallback, useState } from 'react';
import { exportStoresToExcel } from './stores-map.domain';
import { StoresMapFilters } from './StoresMapFilters';
import { StoresMapLegend } from './StoresMapLegend';
import { StoresMapSummary } from './StoresMapSummary';
import { useStoresMap } from './use-stores-map';

const MapPlaceholder = () => (
  <Skeleton
    variant="rounded"
    sx={{ height: '100%', borderRadius: `${PANEL.radiusCard}px` }}
  />
);

// Mapbox pesa y necesita `window`: se baja aparte, con el mismo hueco reservado.
const StoresMapCanvas = dynamic(
  () => import('./StoresMapCanvas').then((mod) => mod.StoresMapCanvas),
  { ssr: false, loading: MapPlaceholder }
);

// Margen que queda debajo del mapa (el de la página).
const BOTTOM_GAP = 24;

/**
 * Mapa de tiendas: cuántas hay, dónde están y cuántos clientes tiene cada una.
 * Los datos y los filtros viven en `useStoresMap`; acá sólo se arma la pantalla.
 */
export default function StoresMap() {
  const map = useStoresMap();
  const ready = !map.isLoading && !map.isError;
  const noMatches = ready && map.activeFilters > 0 && map.stores.length === 0;
  // Dónde empieza la pantalla, medido: arriba hay navbar y pestañas del módulo, y su alto
  // cambia con el ancho. Con ese dato el mapa ocupa justo lo que sobra, sin bajar.
  const [top, setTop] = useState(0);
  const measureTop = useCallback((el: HTMLDivElement | null) => {
    if (el) setTop(Math.round(el.getBoundingClientRect().top + window.scrollY));
  }, []);

  return (
    <Stack
      gap={1.5}
      ref={measureTop}
      sx={{ minHeight: top ? `calc(100dvh - ${top + BOTTOM_GAP}px)` : undefined }}
    >
      <PageHeader
        eyebrow="Tiendas"
        title="Mapa de tiendas"
        description="Mira dónde está cada tienda y cuántos clientes tiene. Toca una tienda para ver sus datos."
        actions={
          <Button
            startIcon={<FileDownloadOutlinedIcon fontSize="small" />}
            disabled={map.stores.length === 0}
            onClick={() => void exportStoresToExcel(map.stores)}
            sx={kitButton.outline}
          >
            Descargar en Excel
          </Button>
        }
      />

      <StoresMapSummary
        summary={map.summary}
        totalStores={map.totalStores}
        ready={ready}
      />

      <StoresMapFilters
        value={map.filters}
        activeCount={map.activeFilters}
        onChange={map.changeFilters}
        onClear={map.clearFilters}
      />

      {map.isError ? (
        <PanelCard sx={{ pb: 2.5, textAlign: 'center' }}>
          <EmptyBlock
            title="No se pudieron cargar las tiendas"
            hint="Revisa tu conexión a internet e inténtalo otra vez."
          />
          <Button
            onClick={() => void map.retry()}
            sx={kitButton.outline}
          >
            Reintentar
          </Button>
        </PanelCard>
      ) : (
        <Box sx={{ position: 'relative', flex: 1, minHeight: { xs: 420, md: 320 } }}>
          {/* Caja con alto fijo: el mapa necesita una medida real para ocupar el 100%. */}
          <Box sx={{ position: 'absolute', inset: 0 }}>
            {map.isLoading ? (
              <MapPlaceholder />
            ) : (
              <StoresMapCanvas
                stores={map.stores}
                height="100%"
              />
            )}
          </Box>
          {noMatches && (
            <PanelCard sx={{ position: 'absolute', top: 12, left: 12, right: 56, maxWidth: 320 }}>
              <EmptyBlock
                title="Ninguna tienda coincide"
                hint="Cambia lo que buscas o toca «Quitar filtros» para ver todas las tiendas."
              />
            </PanelCard>
          )}
        </Box>
      )}

      <StoresMapLegend />
    </Stack>
  );
}
