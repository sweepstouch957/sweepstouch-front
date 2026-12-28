'use client';

import Map, { Marker, NavigationControl, type MapRef } from 'react-map-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import {
  PANEL,
  panelBorder,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { NearbyPromoter } from '@/services/promotor.service';
import type { Store } from '@/services/store.service';
import { Box } from '@mui/material';
import type { Map as MapboxMap } from 'mapbox-gl';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import supercluster from 'supercluster';
import { findClosestStore, hasLocation } from './geo';
import { ClusterMarker, PromoterMarker, StoreMarker } from './map-markers';
import { PromoterMapDialog } from './PromoterMapDialog';
import { StoreMapDialog } from './StoreMapDialog';

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN as string;

type Bounds = [number, number, number, number];
const WHOLE_WORLD: Bounds = [-180, -85, 180, 85];

export interface StoresMapCanvasProps {
  stores: Store[];
  promoters?: NearbyPromoter[];
  height?: number | string;
  initialLat?: number;
  initialLng?: number;
  initialZoom?: number;
  /** Con esto el mapa no abre su ficha de tienda: la pantalla decide qué hacer. */
  onStoreClick?: (store: Store) => void;
  selectedStoreId?: string;
  highlightedPromoterId?: string;
  onHighlightedPromoterOpen?: (promoter: NearbyPromoter) => void;
}

/** `[lng, lat]` de la promotora, o null si no tiene una ubicación que se pueda pintar. */
function promoterPosition(promoter: NearbyPromoter): [number, number] | null {
  const coordinates = promoter.lastLocation?.coordinates;
  if (!Array.isArray(coordinates) || coordinates.length !== 2) return null;
  const lng = Number(coordinates[0]);
  const lat = Number(coordinates[1]);
  return Number.isNaN(lng) || Number.isNaN(lat) ? null : [lng, lat];
}

export const StoresMapCanvas = memo(function StoresMapCanvas({
  stores,
  promoters = [],
  height = 600,
  initialLat = 40.72,
  initialLng = -74,
  initialZoom = 9,
  onStoreClick,
  selectedStoreId,
  highlightedPromoterId,
  onHighlightedPromoterOpen,
}: StoresMapCanvasProps) {
  const mapRef = useRef<MapRef>(null);
  const [openStore, setOpenStore] = useState<Store | null>(null);
  const [openPromoter, setOpenPromoter] = useState<NearbyPromoter | null>(null);
  const [bounds, setBounds] = useState<Bounds>(WHOLE_WORLD);
  const [zoom, setZoom] = useState(initialZoom);

  const handleStoreSelect = useCallback(
    (store: Store) => {
      if (onStoreClick) onStoreClick(store);
      else setOpenStore(store);
    },
    [onStoreClick]
  );

  // Los grupos dependen de lo que se ve: se recalculan al cargar y al terminar de mover.
  const syncViewport = useCallback(({ target }: { target: MapboxMap }) => {
    const visible = target.getBounds();
    setBounds([visible.getWest(), visible.getSouth(), visible.getEast(), visible.getNorth()]);
    setZoom(Math.round(target.getZoom()));
  }, []);

  // Al buscar una promotora: vuela hasta ella y abre su ficha cuando el mapa ya llegó.
  useEffect(() => {
    if (!highlightedPromoterId || !mapRef.current) return;
    const promoter = promoters.find((p) => p._id === highlightedPromoterId);
    if (!promoter?.lastLocation?.coordinates) return;
    const [lng, lat] = promoter.lastLocation.coordinates;
    mapRef.current.flyTo({ center: [lng, lat], zoom: 13, duration: 1400, essential: true });
    const timer = setTimeout(() => {
      setOpenPromoter(promoter);
      onHighlightedPromoterOpen?.(promoter);
    }, 800);
    return () => clearTimeout(timer);
    // Sólo al cambiar la buscada: la lista de promotoras se refresca sola y volvería a volar.
  }, [highlightedPromoterId]); // eslint-disable-line react-hooks/exhaustive-deps

  const clusterIndex = useMemo(() => {
    const points = stores.filter(hasLocation).map((store) => ({
      type: 'Feature' as const,
      properties: { cluster: false, storeId: store._id, store },
      geometry: { type: 'Point' as const, coordinates: store.location!.coordinates },
    }));
    const index = new supercluster({ radius: 60, maxZoom: 20 });
    index.load(points);
    return index;
  }, [stores]);

  const clusters = useMemo(
    () => clusterIndex.getClusters(bounds, zoom),
    [clusterIndex, bounds, zoom]
  );

  const closestStore = useMemo(() => {
    const coordinates = openPromoter?.lastLocation?.coordinates;
    return coordinates ? findClosestStore(coordinates, stores) : null;
  }, [openPromoter, stores]);

  return (
    <>
      <Box
        sx={{
          width: '100%',
          height,
          borderRadius: `${PANEL.radiusCard}px`,
          overflow: 'hidden',
          border: panelBorder,
        }}
      >
        <Map
          ref={mapRef}
          initialViewState={{ latitude: initialLat, longitude: initialLng, zoom: initialZoom }}
          mapStyle="mapbox://styles/mapbox/light-v10"
          mapboxAccessToken={MAPBOX_TOKEN}
          style={{ width: '100%', height: '100%' }}
          onLoad={syncViewport}
          onMoveEnd={syncViewport}
        >
          <NavigationControl position="top-right" />

          {clusters.map((cluster: any) => {
            const [lng, lat] = cluster.geometry.coordinates;

            if (cluster.properties.cluster) {
              return (
                <Marker
                  key={`cluster-${cluster.id}`}
                  longitude={lng}
                  latitude={lat}
                  anchor="bottom"
                >
                  <ClusterMarker count={cluster.properties.point_count} />
                </Marker>
              );
            }

            const store: Store = cluster.properties.store;
            return (
              <Marker
                key={store._id}
                longitude={lng}
                latitude={lat}
                anchor="bottom"
              >
                <StoreMarker
                  store={store}
                  isSelected={selectedStoreId === store._id}
                  onSelect={handleStoreSelect}
                />
              </Marker>
            );
          })}

          {promoters.map((promoter) => {
            const position = promoterPosition(promoter);
            if (!position) return null;
            return (
              <Marker
                key={`promoter-${promoter._id}`}
                longitude={position[0]}
                latitude={position[1]}
                anchor="bottom"
              >
                <PromoterMarker
                  promoter={promoter}
                  isHighlighted={highlightedPromoterId === promoter._id}
                  onSelect={setOpenPromoter}
                />
              </Marker>
            );
          })}
        </Map>
      </Box>

      {openStore && (
        <StoreMapDialog
          store={openStore}
          onClose={() => setOpenStore(null)}
        />
      )}
      {openPromoter && (
        <PromoterMapDialog
          promoter={openPromoter}
          closestStore={closestStore}
          onClose={() => setOpenPromoter(null)}
        />
      )}
    </>
  );
});
