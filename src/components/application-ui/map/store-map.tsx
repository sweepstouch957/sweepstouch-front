// src/components/stores/StoreMap.tsx
'use client';

import Map, { Marker, NavigationControl } from 'react-map-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { Avatar, Box, Typography } from '@mui/material';

type Props = {
  mapboxToken: string;
  /** Centro inicial y posición del pin. */
  lng: number;
  lat: number;
  /** Sin pin: se muestra el mapa centrado en `lng/lat` y un aviso encima. */
  hasCoords: boolean;
  edit: boolean;
  image?: string;
  name: string;
  onClick: (e: any) => void;
  onMarkerDragEnd: (e: any) => void;
};

const INITIAL_ZOOM = 12;

export default function StoreMap({
  mapboxToken,
  lng,
  lat,
  hasCoords,
  edit,
  image,
  name,
  onClick,
  onMarkerDragEnd,
}: Props) {
  return (
    <Box
      sx={{
        position: 'relative',
        width: '100%',
        height: 280,
        borderRadius: 2,
        overflow: 'hidden',
        border: (t) => `1px solid ${t.palette.divider}`,
      }}
    >
      <Map
        mapboxAccessToken={mapboxToken}
        initialViewState={{ longitude: lng, latitude: lat, zoom: INITIAL_ZOOM }}
        onClick={onClick}
        mapStyle="mapbox://styles/mapbox/light-v11"
        style={{ width: '100%', height: '100%' }}
      >
        <NavigationControl position="top-right" />
        {hasCoords && (
          <Marker
            longitude={lng}
            latitude={lat}
            anchor="bottom"
            draggable={edit}
            onDragEnd={onMarkerDragEnd}
          >
            <Avatar
              src={image}
              alt={name}
              sx={{ width: 36, height: 36, border: '2px solid', borderColor: 'primary.main', boxShadow: 2 }}
            />
          </Marker>
        )}
      </Map>
      {!hasCoords && (
        // Encima del mapa y arriba: debajo quedaba fuera de la caja (overflow) y nunca se veía.
        // `right` deja libre el control de zoom.
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{
            position: 'absolute',
            top: 8,
            left: 8,
            right: 48,
            px: 1,
            py: 0.5,
            borderRadius: 1,
            bgcolor: 'background.paper',
            border: (t) => `1px solid ${t.palette.divider}`,
          }}
        >
          {edit
            ? 'Sin pin. Haz clic en el mapa para ubicar la tienda.'
            : 'No hay coordenadas guardadas para esta tienda.'}
        </Typography>
      )}
    </Box>
  );
}
